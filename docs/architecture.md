# PowerEVLK — System Architecture & Implementation Reference

**PowerEVLK** is a web-first, offline-resilient **Progressive Web App (PWA)** for EV charging station discovery and crowdsourced reliability across Sri Lanka. It is backed by **Supabase (PostgreSQL + PostGIS)** with **no image storage** and **no live battery percentage (SoC)** in Phase 1, designed so a future **Flutter** mobile app plugs directly into the same database views and RPCs.

## High-Level Architecture

- **Frontend & BFF:** Next.js 15 App Router (TypeScript, Tailwind CSS v4) hosted on Vercel.
- **Interactive Map:** MapLibre GL JS with OpenFreeMap vector tiles (zero API key, HiDPI crisp rendering, policy-compliant) + full **List View** fallback for offline/low-signal regions.
- **Database & Spatial Layer:** Supabase PostgreSQL + PostGIS (`stations`, `connectors`, `check_ins`, `station_submissions`), GIST + GIN indexes, read views (`verified_stations_view`, `public_check_ins_view`), and transactional RPCs (`get_nearby_stations`, `submit_check_in`, `approve_station_submission`).
- **Anti-Spam & Security:** Cloudflare Turnstile + salted HMAC-SHA256 IP hashing + CGNAT-safe device/IP rate limiting + strict Row Level Security (RLS) on all tables.
- **Keep-Alive:** GitHub Actions cron hitting `GET /api/health` (`Cache-Control: no-store`) every 3 days to execute a lightweight Supabase query.

## Key Engineering Decisions

1. **Dual `lat`/`lng` + Trigger-Synced `GEOGRAPHY(Point, 4326)`:** Avoids hex-WKB decoding in Next.js/Flutter and simplifies data seeding/moderation while retaining full PostGIS spatial indexing (`ST_DWithin` / `ST_Distance`).
2. **Multi-Corridor Support:** `stations.corridors TEXT[]` with a GIN index lets hub cities (Colombo, Kandy, Galle, Dambulla) appear on all relevant highway corridors.
3. **CGNAT-Friendly Rate Limiting:** Mobile carriers in Sri Lanka share IPv4 addresses across users. Check-ins limit to 1 per `(station, device_hash)` per hour and 3 per `(station, ip_hash)` per hour behind Cloudflare Turnstile.
4. **Trust & Status Decay:**
   - **0–4 hours:** High confidence (solid status badge).
   - **4–24 hours:** Medium confidence (muted badge with *"Verified Xh ago"*).
   - **>24 hours / never verified:** Low confidence (neutral grey *"Unverified recently"*, retaining the last note inside the station drawer).
5. **Offline Resilience:** Custom Service Worker (`public/sw.js`) caches `/api/stations` JSON with stale-while-revalidate and caches the app shell so drivers can always browse nearby chargers and tap out to Google Maps/Waze even without signal.
