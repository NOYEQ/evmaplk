# PowerEVLK

**PowerEVLK** is a web-first, offline-resilient Progressive Web App (PWA) for discovering EV charging stations and viewing crowdsourced live reliability across Sri Lanka. Built with **Next.js 15 App Router**, **MapLibre GL JS + OpenFreeMap**, and **Supabase (PostgreSQL + PostGIS)**.

## Quick Start (Local Development)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment variables:
   ```bash
   cp .env.example .env.local
   ```
   By default, `USE_MOCK_DATA=true` runs the entire app locally using the built-in Sri Lanka starter dataset (including live check-ins, host submissions, and `/admin` moderation) with zero external credentials required.
3. Run the dev server:
   ```bash
   npm run dev
   ```

## Syncing Real Sri Lanka Station Data (OpenStreetMap + Open Charge Map)

PowerEVLK ships with a built-in open-data importer (`scripts/sync-stations.mjs`):

```bash
# Fetches live Sri Lanka stations from OpenStreetMap Overpass (free, no key needed)
# Automatically also merges Open Charge Map when OPENCHARGEMAP_API_KEY is set in .env.local
npm run sync:stations

# Optional: upsert imported stations directly into your live Supabase database
npm run sync:stations -- --push-supabase
```

The importer generates:
- `src/lib/data/imported-stations.json` — automatically merged into local dev (`USE_MOCK_DATA=true`)
- `supabase/seed-imported.sql` — idempotent SQL you can paste into the Supabase SQL Editor alongside `supabase/seed.sql`

## Connecting Live Supabase & Cloudflare Turnstile

1. Create a free Supabase project and run the SQL migration in the Supabase SQL Editor:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/seed.sql` (curated starter hubs)
   - `supabase/seed-imported.sql` (real OpenStreetMap / Open Charge Map Sri Lanka stations)
2. Create a free Cloudflare Turnstile site key + secret key.
3. Set `USE_MOCK_DATA=false` and fill in your keys in `.env.local` (and Vercel project settings):
   - `NEXT_PUBLIC_SITE_URL`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
   - `TURNSTILE_SECRET_KEY`
   - `IP_HASH_SECRET` (`openssl rand -hex 32`)
   - `ADMIN_SECRET` (passphrase for `/admin` moderation queue)
4. In GitHub repository settings → Variables, set `SITE_URL` (`https://noyeq.com/powerevlk`) so `.github/workflows/keep-alive.yml` pings `/api/health` every 3 days to keep Supabase free tier awake.

## Scripts

- `npm run dev` — Start local Next.js dev server
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript type checking
- `npm test` — Run Vitest unit tests
- `npm run build` — Production build (including SSG/ISR city, corridor, and station pages)
