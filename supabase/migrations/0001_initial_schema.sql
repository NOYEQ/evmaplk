-- ============================================================================
-- EVMapLK — Phase 1 Initial Schema (Supabase PostgreSQL + PostGIS)
-- Run directly in Supabase SQL Editor or via `supabase db push`
-- ============================================================================

-- 1. Enable PostGIS in Supabase's `extensions` schema (avoids public.rls_auto_enable() conflict on spatial_ref_sys)
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;

-- 2. Enum Types
DO $$ BEGIN
  CREATE TYPE public.connector_type AS ENUM (
    'CCS2',
    'CHAdeMO',
    'Type 2',
    'GB/T',
    'Wall Outlet (3.3kW)',
    'E-Bike / 3-Wheeler'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.station_status AS ENUM (
    'working',
    'queue',
    'offline',
    'blocked',
    'unknown'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 3. Stations Table (Core Directory)
CREATE TABLE IF NOT EXISTS public.stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  network TEXT NOT NULL DEFAULT 'Independent',
  city TEXT NOT NULL,
  city_slug TEXT NOT NULL,
  corridors TEXT[] NOT NULL DEFAULT '{}',
  address TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL CHECK (lat BETWEEN 5.5 AND 10.2),
  lng DOUBLE PRECISION NOT NULL CHECK (lng BETWEEN 79.2 AND 82.2),
  location extensions.geography(Point, 4326) NOT NULL,
  google_maps_url TEXT,
  is_24_hours BOOLEAN NOT NULL DEFAULT false,
  is_verified BOOLEAN NOT NULL DEFAULT false,

  -- Computed/Cached status updated atomically via submit_check_in RPC
  current_status public.station_status NOT NULL DEFAULT 'unknown',
  last_verified_at TIMESTAMPTZ,

  -- Flexible metadata: amenities, parkingNotes, phone, pricingNote, operatorApp
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Keep PostGIS geography, normalized city_slug, and updated_at in sync automatically
CREATE OR REPLACE FUNCTION public.sync_station_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, extensions
AS $$
BEGIN
  NEW.location := extensions.ST_SetSRID(extensions.ST_MakePoint(NEW.lng, NEW.lat), 4326)::extensions.geography;
  IF NEW.city_slug IS NULL OR length(trim(NEW.city_slug)) = 0 THEN
    NEW.city_slug := trim(both '-' from lower(regexp_replace(trim(NEW.city), '[^a-zA-Z0-9]+', '-', 'g')));
  END IF;
  IF TG_OP = 'UPDATE' THEN
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_station_fields ON public.stations;
CREATE TRIGGER trg_sync_station_fields
  BEFORE INSERT OR UPDATE ON public.stations
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_station_fields();

CREATE INDEX IF NOT EXISTS idx_stations_location ON public.stations USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_stations_city_slug ON public.stations (city_slug);
CREATE INDEX IF NOT EXISTS idx_stations_corridors ON public.stations USING GIN (corridors);
CREATE INDEX IF NOT EXISTS idx_stations_verified ON public.stations (is_verified) WHERE is_verified = true;

-- 4. Connectors Table (1-to-Many per station)
CREATE TABLE IF NOT EXISTS public.connectors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  station_id UUID NOT NULL REFERENCES public.stations(id) ON DELETE CASCADE,
  type public.connector_type NOT NULL,
  power_kw NUMERIC(5,2) NOT NULL CHECK (power_kw > 0),
  port_count INTEGER NOT NULL DEFAULT 1 CHECK (port_count > 0),
  current_type TEXT NOT NULL CHECK (current_type IN ('AC', 'DC'))
);

CREATE INDEX IF NOT EXISTS idx_connectors_station_id ON public.connectors (station_id);
CREATE INDEX IF NOT EXISTS idx_connectors_type ON public.connectors (type);

-- 5. Check-Ins Table (Crowdsourced text-only status reports)
CREATE TABLE IF NOT EXISTS public.check_ins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  station_id UUID NOT NULL REFERENCES public.stations(id) ON DELETE CASCADE,
  status public.station_status NOT NULL,
  note TEXT CHECK (note IS NULL OR char_length(note) <= 280),
  ip_hash TEXT,
  device_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_check_ins_station_time
  ON public.check_ins (station_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_check_ins_rate_limit_ip
  ON public.check_ins (station_id, ip_hash, created_at DESC)
  WHERE ip_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_check_ins_rate_limit_device
  ON public.check_ins (station_id, device_hash, created_at DESC)
  WHERE device_hash IS NOT NULL;

-- 6. Host / New Station Submissions (Moderation Queue)
CREATE TABLE IF NOT EXISTS public.station_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  network TEXT NOT NULL DEFAULT 'Hospitality / Private',
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL CHECK (lat BETWEEN 5.5 AND 10.2),
  lng DOUBLE PRECISION NOT NULL CHECK (lng BETWEEN 79.2 AND 82.2),
  connector_summary TEXT NOT NULL,
  contact_phone TEXT,
  notes TEXT CHECK (notes IS NULL OR char_length(notes) <= 500),
  ip_hash TEXT,
  review_status TEXT NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending', 'approved', 'rejected')),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_submissions_review_status
  ON public.station_submissions (review_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submissions_ip_time
  ON public.station_submissions (ip_hash, created_at DESC)
  WHERE ip_hash IS NOT NULL;

-- 7. Read Views (Shared by Next.js Web/PWA and future Flutter app)
CREATE OR REPLACE VIEW public.verified_stations_view
WITH (security_invoker = true) AS
SELECT
  s.id,
  s.slug,
  s.name,
  s.network,
  s.city,
  s.city_slug,
  s.corridors,
  s.address,
  s.lat,
  s.lng,
  s.google_maps_url,
  s.is_24_hours,
  s.current_status,
  s.last_verified_at,
  s.metadata,
  s.created_at,
  s.updated_at,
  COALESCE(
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', c.id,
          'type', c.type,
          'power_kw', c.power_kw,
          'port_count', c.port_count,
          'current_type', c.current_type
        )
        ORDER BY c.power_kw DESC, c.type ASC
      )
      FROM public.connectors c
      WHERE c.station_id = s.id
    ),
    '[]'::jsonb
  ) AS connectors
FROM public.stations s
WHERE s.is_verified = true;

CREATE OR REPLACE VIEW public.public_check_ins_view
WITH (security_invoker = true) AS
SELECT
  ci.id,
  ci.station_id,
  ci.status,
  ci.note,
  ci.created_at
FROM public.check_ins ci
JOIN public.stations s ON s.id = ci.station_id
WHERE s.is_verified = true
  AND ci.created_at >= now() - interval '30 days';

-- 8. Spatial Radius Search RPC (PostGIS)
CREATE OR REPLACE FUNCTION public.get_nearby_stations(
  user_lat DOUBLE PRECISION,
  user_lng DOUBLE PRECISION,
  radius_meters INTEGER DEFAULT 15000
)
RETURNS TABLE (
  id UUID,
  slug TEXT,
  name TEXT,
  network TEXT,
  city TEXT,
  city_slug TEXT,
  current_status public.station_status,
  last_verified_at TIMESTAMPTZ,
  distance_meters DOUBLE PRECISION,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SET search_path = public, extensions
AS $$
  SELECT
    s.id,
    s.slug,
    s.name,
    s.network,
    s.city,
    s.city_slug,
    s.current_status,
    s.last_verified_at,
    extensions.ST_Distance(
      s.location,
      extensions.ST_SetSRID(extensions.ST_MakePoint(user_lng, user_lat), 4326)::extensions.geography
    ) AS distance_meters,
    s.lat,
    s.lng
  FROM public.stations s
  WHERE s.is_verified = true
    AND extensions.ST_DWithin(
      s.location,
      extensions.ST_SetSRID(extensions.ST_MakePoint(user_lng, user_lat), 4326)::extensions.geography,
      radius_meters
    )
  ORDER BY distance_meters ASC;
$$;

-- 9. Atomic Check-In RPC (Server-only via service_role)
-- Enforces CGNAT-safe rate limits:
--   - max 1 check-in per (station, device_hash) per hour
--   - max 3 check-ins per (station, ip_hash) per hour
CREATE OR REPLACE FUNCTION public.submit_check_in(
  p_station_id UUID,
  p_status public.station_status,
  p_note TEXT DEFAULT NULL,
  p_ip_hash TEXT DEFAULT NULL,
  p_device_hash TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_station_slug TEXT;
  v_recent_device_count INTEGER := 0;
  v_recent_ip_count INTEGER := 0;
  v_inserted_id UUID;
  v_now TIMESTAMPTZ := now();
BEGIN
  SELECT slug INTO v_station_slug
  FROM public.stations
  WHERE id = p_station_id AND is_verified = true;

  IF v_station_slug IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'STATION_NOT_FOUND');
  END IF;

  IF p_device_hash IS NOT NULL THEN
    SELECT count(*) INTO v_recent_device_count
    FROM public.check_ins
    WHERE station_id = p_station_id
      AND device_hash = p_device_hash
      AND created_at >= v_now - interval '1 hour';

    IF v_recent_device_count >= 1 THEN
      RETURN jsonb_build_object('ok', false, 'error', 'RATE_LIMITED_DEVICE');
    END IF;
  END IF;

  IF p_ip_hash IS NOT NULL THEN
    SELECT count(*) INTO v_recent_ip_count
    FROM public.check_ins
    WHERE station_id = p_station_id
      AND ip_hash = p_ip_hash
      AND created_at >= v_now - interval '1 hour';

    IF v_recent_ip_count >= 3 THEN
      RETURN jsonb_build_object('ok', false, 'error', 'RATE_LIMITED_IP');
    END IF;
  END IF;

  INSERT INTO public.check_ins (station_id, status, note, ip_hash, device_hash, created_at)
  VALUES (p_station_id, p_status, NULLIF(trim(COALESCE(p_note, '')), ''), p_ip_hash, p_device_hash, v_now)
  RETURNING id INTO v_inserted_id;

  UPDATE public.stations
  SET
    current_status = p_status,
    last_verified_at = v_now
  WHERE id = p_station_id;

  RETURN jsonb_build_object(
    'ok', true,
    'checkInId', v_inserted_id,
    'stationSlug', v_station_slug,
    'status', p_status,
    'verifiedAt', v_now
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_check_in(UUID, public.station_status, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_check_in(UUID, public.station_status, TEXT, TEXT, TEXT) TO service_role;

-- 10. Moderation Helper RPC: Promote an approved submission into stations
CREATE OR REPLACE FUNCTION public.approve_station_submission(
  p_submission_id UUID,
  p_slug TEXT,
  p_corridors TEXT[] DEFAULT '{}',
  p_is_24_hours BOOLEAN DEFAULT false
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sub public.station_submissions%ROWTYPE;
  v_station_id UUID;
BEGIN
  SELECT * INTO v_sub
  FROM public.station_submissions
  WHERE id = p_submission_id
    AND review_status = 'pending';

  IF v_sub.id IS NULL THEN
    RAISE EXCEPTION 'Pending submission % not found', p_submission_id;
  END IF;

  INSERT INTO public.stations (
    slug, name, network, city, city_slug, corridors,
    address, lat, lng, is_24_hours, is_verified, metadata
  )
  VALUES (
    p_slug,
    v_sub.name,
    v_sub.network,
    v_sub.city,
    trim(both '-' from lower(regexp_replace(trim(v_sub.city), '[^a-zA-Z0-9]+', '-', 'g'))),
    COALESCE(p_corridors, '{}'),
    v_sub.address,
    v_sub.lat,
    v_sub.lng,
    p_is_24_hours,
    true,
    jsonb_strip_nulls(jsonb_build_object(
      'connectorSummaryRaw', v_sub.connector_summary,
      'phone', v_sub.contact_phone,
      'parkingNotes', v_sub.notes
    ))
  )
  RETURNING id INTO v_station_id;

  UPDATE public.station_submissions
  SET review_status = 'approved', reviewed_at = now()
  WHERE id = p_submission_id;

  RETURN v_station_id;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_station_submission(UUID, TEXT, TEXT[], BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_station_submission(UUID, TEXT, TEXT[], BOOLEAN) TO service_role;

-- 11. Row Level Security (RLS)
ALTER TABLE public.stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.station_submissions ENABLE ROW LEVEL SECURITY;

-- Stations: public read for verified rows only
DROP POLICY IF EXISTS "Public read verified stations" ON public.stations;
CREATE POLICY "Public read verified stations"
  ON public.stations FOR SELECT
  TO anon, authenticated
  USING (is_verified = true);

-- Connectors: public read only if parent station is verified
DROP POLICY IF EXISTS "Public read connectors for verified stations" ON public.connectors;
CREATE POLICY "Public read connectors for verified stations"
  ON public.connectors FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.stations s
      WHERE s.id = connectors.station_id
        AND s.is_verified = true
    )
  );

-- Check-ins: column-level grant hides ip_hash & device_hash from public roles
REVOKE SELECT ON public.check_ins FROM anon, authenticated;
GRANT SELECT (id, station_id, status, note, created_at) ON public.check_ins TO anon, authenticated;

DROP POLICY IF EXISTS "Public read recent check-ins for verified stations" ON public.check_ins;
CREATE POLICY "Public read recent check-ins for verified stations"
  ON public.check_ins FOR SELECT
  TO anon, authenticated
  USING (
    created_at >= now() - interval '30 days'
    AND EXISTS (
      SELECT 1 FROM public.stations s
      WHERE s.id = check_ins.station_id
        AND s.is_verified = true
    )
  );

-- Submissions: zero public access (service_role only)
REVOKE ALL ON public.station_submissions FROM anon, authenticated;

-- Grant read access on public views
GRANT SELECT ON public.verified_stations_view TO anon, authenticated;
GRANT SELECT ON public.public_check_ins_view TO anon, authenticated;
