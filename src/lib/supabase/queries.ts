import { slugify } from "@/lib/geo";
import {
  mockCreateSubmission,
  mockGetAllStations,
  mockGetCheckInsByStationId,
  mockListSubmissions,
  mockModerateSubmission,
  mockSubmitCheckIn,
} from "@/lib/supabase/mock-store";
import {
  getSupabasePublicServerClient,
  getSupabaseServiceClient,
  isMockDataMode,
} from "@/lib/supabase/server";
import type {
  CheckIn,
  Station,
  StationConnector,
  StationMetadata,
  StationStatus,
  StationSubmission,
} from "@/types/station";

function normalizeStationRow(row: Record<string, unknown>): Station {
  const rawConnectors = Array.isArray(row.connectors) ? row.connectors : [];
  const connectors: StationConnector[] = rawConnectors.map((item) => {
    const c = item as Record<string, unknown>;
    return {
      id: String(c.id ?? ""),
      type: c.type as StationConnector["type"],
      power_kw: Number(c.power_kw ?? 0),
      port_count: Number(c.port_count ?? 1),
      current_type: (c.current_type === "DC" ? "DC" : "AC") as "AC" | "DC",
    };
  });

  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    network: String(row.network ?? "Independent"),
    city: String(row.city),
    city_slug: String(row.city_slug ?? slugify(String(row.city ?? ""))),
    corridors: Array.isArray(row.corridors)
      ? row.corridors.map(String)
      : [],
    address: String(row.address ?? ""),
    lat: Number(row.lat),
    lng: Number(row.lng),
    google_maps_url: row.google_maps_url ? String(row.google_maps_url) : null,
    is_24_hours: Boolean(row.is_24_hours),
    current_status: (row.current_status ?? "unknown") as StationStatus,
    last_verified_at: row.last_verified_at ? String(row.last_verified_at) : null,
    metadata: (row.metadata && typeof row.metadata === "object"
      ? row.metadata
      : {}) as StationMetadata,
    connectors,
  };
}

export async function getAllVerifiedStations(): Promise<Station[]> {
  if (isMockDataMode()) {
    return mockGetAllStations();
  }

  const supabase = getSupabasePublicServerClient();
  const { data, error } = await supabase
    .from("verified_stations_view")
    .select("*")
    .order("city", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch stations: ${error.message}`);
  }

  return (data ?? []).map((row) =>
    normalizeStationRow(row as Record<string, unknown>),
  );
}

export async function getStationBySlug(slug: string): Promise<Station | null> {
  if (isMockDataMode()) {
    return mockGetAllStations().find((s) => s.slug === slug) ?? null;
  }

  const supabase = getSupabasePublicServerClient();
  const { data, error } = await supabase
    .from("verified_stations_view")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch station "${slug}": ${error.message}`);
  }

  return data ? normalizeStationRow(data as Record<string, unknown>) : null;
}

export async function getStationsByCitySlug(citySlug: string): Promise<Station[]> {
  const normalized = slugify(citySlug);
  if (isMockDataMode()) {
    return mockGetAllStations().filter((s) => s.city_slug === normalized);
  }

  const supabase = getSupabasePublicServerClient();
  const { data, error } = await supabase
    .from("verified_stations_view")
    .select("*")
    .eq("city_slug", normalized)
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch city stations: ${error.message}`);
  }

  return (data ?? []).map((row) =>
    normalizeStationRow(row as Record<string, unknown>),
  );
}

export async function getStationsByCorridorSlug(
  corridorSlug: string,
): Promise<Station[]> {
  if (isMockDataMode()) {
    return mockGetAllStations().filter((s) =>
      s.corridors.includes(corridorSlug),
    );
  }

  const supabase = getSupabasePublicServerClient();
  const { data, error } = await supabase
    .from("verified_stations_view")
    .select("*")
    .contains("corridors", [corridorSlug])
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch corridor stations: ${error.message}`);
  }

  return (data ?? []).map((row) =>
    normalizeStationRow(row as Record<string, unknown>),
  );
}

export async function getCitySummaries(): Promise<
  Array<{ city: string; citySlug: string; count: number; dcFastCount: number }>
> {
  const stations = await getAllVerifiedStations();
  const map = new Map<
    string,
    { city: string; citySlug: string; count: number; dcFastCount: number }
  >();

  for (const s of stations) {
    const existing = map.get(s.city_slug);
    const hasDc = s.connectors.some((c) => c.current_type === "DC");
    if (existing) {
      existing.count += 1;
      if (hasDc) existing.dcFastCount += 1;
    } else {
      map.set(s.city_slug, {
        city: s.city,
        citySlug: s.city_slug,
        count: 1,
        dcFastCount: hasDc ? 1 : 0,
      });
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.count - a.count || a.city.localeCompare(b.city),
  );
}

export async function getRecentCheckIns(
  stationId: string,
  limit = 20,
): Promise<CheckIn[]> {
  if (isMockDataMode()) {
    return mockGetCheckInsByStationId(stationId, limit);
  }

  const supabase = getSupabasePublicServerClient();
  const { data, error } = await supabase
    .from("public_check_ins_view")
    .select("id, station_id, status, note, created_at")
    .eq("station_id", stationId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to fetch check-ins: ${error.message}`);
  }

  return (data ?? []) as CheckIn[];
}

export async function submitCheckInRecord(params: {
  stationId: string;
  status: Exclude<StationStatus, "unknown">;
  note?: string;
  ipHash: string;
  deviceHash?: string;
}): Promise<
  | {
      ok: true;
      checkInId: string;
      stationSlug: string;
      status: Exclude<StationStatus, "unknown">;
      verifiedAt: string;
    }
  | {
      ok: false;
      error: "STATION_NOT_FOUND" | "RATE_LIMITED_DEVICE" | "RATE_LIMITED_IP" | "SERVER_ERROR";
    }
> {
  if (isMockDataMode()) {
    const res = mockSubmitCheckIn(params);
    if (!res.ok) return res;
    return {
      ok: true,
      checkInId: res.checkIn.id,
      stationSlug: res.stationSlug,
      status: res.status,
      verifiedAt: res.verifiedAt,
    };
  }

  const supabase = getSupabaseServiceClient();
  const { data, error } = await supabase.rpc("submit_check_in", {
    p_station_id: params.stationId,
    p_status: params.status,
    p_note: params.note ?? null,
    p_ip_hash: params.ipHash,
    p_device_hash: params.deviceHash ?? null,
  });

  if (error || !data) {
    return { ok: false, error: "SERVER_ERROR" };
  }

  const payload = data as {
    ok?: boolean;
    error?: string;
    checkInId?: string;
    stationSlug?: string;
    status?: Exclude<StationStatus, "unknown">;
    verifiedAt?: string;
  };

  if (!payload.ok) {
    const errCode = payload.error;
    if (
      errCode === "STATION_NOT_FOUND" ||
      errCode === "RATE_LIMITED_DEVICE" ||
      errCode === "RATE_LIMITED_IP"
    ) {
      return { ok: false, error: errCode };
    }
    return { ok: false, error: "SERVER_ERROR" };
  }

  return {
    ok: true,
    checkInId: String(payload.checkInId),
    stationSlug: String(payload.stationSlug),
    status: payload.status ?? params.status,
    verifiedAt: String(payload.verifiedAt),
  };
}

export async function createSubmissionRecord(params: {
  name: string;
  network: string;
  city: string;
  address: string;
  lat: number;
  lng: number;
  connectorSummary: string;
  contactPhone?: string;
  notes?: string;
  ipHash: string;
}): Promise<
  | { ok: true; id: string }
  | { ok: false; error: "RATE_LIMITED_DAILY" | "SERVER_ERROR" }
> {
  if (isMockDataMode()) {
    return mockCreateSubmission(params);
  }

  const supabase = getSupabaseServiceClient();
  const oneDayAgoIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { count, error: countError } = await supabase
    .from("station_submissions")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", params.ipHash)
    .gte("created_at", oneDayAgoIso);

  if (countError) {
    return { ok: false, error: "SERVER_ERROR" };
  }

  if ((count ?? 0) >= 5) {
    return { ok: false, error: "RATE_LIMITED_DAILY" };
  }

  const { data, error } = await supabase
    .from("station_submissions")
    .insert({
      name: params.name,
      network: params.network,
      city: params.city,
      address: params.address,
      lat: params.lat,
      lng: params.lng,
      connector_summary: params.connectorSummary,
      contact_phone: params.contactPhone ?? null,
      notes: params.notes ?? null,
      ip_hash: params.ipHash,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: "SERVER_ERROR" };
  }

  return { ok: true, id: String(data.id) };
}

export async function listSubmissionsForAdmin(): Promise<StationSubmission[]> {
  if (isMockDataMode()) {
    return mockListSubmissions();
  }

  const supabase = getSupabaseServiceClient();
  const { data, error } = await supabase
    .from("station_submissions")
    .select(
      "id, name, network, city, address, lat, lng, connector_summary, contact_phone, notes, review_status, reviewed_at, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    throw new Error(`Failed to list submissions: ${error.message}`);
  }

  return (data ?? []) as StationSubmission[];
}

export async function moderateSubmission(params: {
  submissionId: string;
  action: "approve" | "reject";
  slug?: string;
  corridors?: string[];
  is24Hours?: boolean;
}): Promise<{ ok: true; stationId?: string } | { ok: false; error: string }> {
  if (isMockDataMode()) {
    return mockModerateSubmission(params);
  }

  const supabase = getSupabaseServiceClient();

  if (params.action === "reject") {
    const { error } = await supabase
      .from("station_submissions")
      .update({ review_status: "rejected", reviewed_at: new Date().toISOString() })
      .eq("id", params.submissionId)
      .eq("review_status", "pending");

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }

  const { data: sub, error: fetchError } = await supabase
    .from("station_submissions")
    .select("name, city")
    .eq("id", params.submissionId)
    .single();

  if (fetchError || !sub) {
    return { ok: false, error: "Submission not found" };
  }

  const finalSlug = params.slug || slugify(`${sub.city}-${sub.name}`);

  const { data, error } = await supabase.rpc("approve_station_submission", {
    p_submission_id: params.submissionId,
    p_slug: finalSlug,
    p_corridors: params.corridors ?? [],
    p_is_24_hours: Boolean(params.is24Hours),
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, stationId: String(data) };
}

export async function checkDatabaseHealth(): Promise<{
  ok: boolean;
  mode: "mock" | "supabase";
  stationCount?: number;
  error?: string;
}> {
  if (isMockDataMode()) {
    return {
      ok: true,
      mode: "mock",
      stationCount: mockGetAllStations().length,
    };
  }

  try {
    const supabase = getSupabasePublicServerClient();
    const { count, error, status } = await supabase
      .from("stations")
      .select("id", { count: "exact" })
      .eq("is_verified", true)
      .limit(1);

    if (error || status >= 400) {
      return {
        ok: false,
        mode: "supabase",
        error: error?.message || `Supabase returned HTTP ${status}`,
      };
    }

    return { ok: true, mode: "supabase", stationCount: count ?? 0 };
  } catch (err) {
    return {
      ok: false,
      mode: "supabase",
      error: err instanceof Error ? err.message : "Unknown database error",
    };
  }
}
