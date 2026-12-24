#!/usr/bin/env node
/**
 * PowerEVLK Station Importer & Sync Script
 *
 * Pulls real Sri Lanka EV charging stations from:
 *   1. OpenStreetMap Overpass API (always runs — free, no API key required)
 *   2. Open Charge Map API v3 (runs automatically when OPENCHARGEMAP_API_KEY is set)
 *
 * Outputs:
 *   - src/lib/data/imported-stations.json  (used automatically in local mock mode)
 *   - supabase/seed-imported.sql           (idempotent SQL ready for Supabase SQL Editor)
 *
 * Optional:
 *   Pass `--push-supabase` to upsert directly into Supabase when
 *   NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are configured.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUTPUT_JSON = path.join(ROOT, "src/lib/data/imported-stations.json");
const OUTPUT_SQL = path.join(ROOT, "supabase/seed-imported.sql");

// Load .env.local if present so `npm run sync:stations` picks up keys automatically
function loadEnvLocal() {
  const envPath = path.join(ROOT, ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let value = trimmed.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnvLocal();

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

// Bounding-box query is ~10x faster and far more reliable than `area` lookups on public Overpass mirrors
const OVERPASS_QUERY = `
[out:json][timeout:30];
(
  node["amenity"="charging_station"](5.85,79.55,9.90,81.95);
  way["amenity"="charging_station"](5.85,79.55,9.90,81.95);
  relation["amenity"="charging_station"](5.85,79.55,9.90,81.95);
);
out center tags;
`.trim();

function isInsideSriLanka(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < 5.85 || lat > 9.9 || lng < 79.55 || lng > 81.95) return false;
  // Exclude Tamil Nadu / Rameswaram corner in the northwest of the bounding box
  if (lat > 8.9 && lng < 79.72) return false;
  if (lat > 9.35 && lng < 79.82) return false;
  return true;
}

// Reference Sri Lankan cities for fallback city inference when OSM omits addr:city
const SRI_LANKA_CITIES = [
  { name: "Colombo", lat: 6.9271, lng: 79.8612, corridors: ["colombo-kandy", "colombo-galle", "colombo-negombo-airport", "southern-expressway"] },
  { name: "Dehiwala-Mount Lavinia", lat: 6.8301, lng: 79.8801, corridors: ["colombo-galle"] },
  { name: "Moratuwa", lat: 6.773, lng: 79.8816, corridors: ["colombo-galle"] },
  { name: "Panadura", lat: 6.7132, lng: 79.9074, corridors: ["colombo-galle"] },
  { name: "Kalutara", lat: 6.5854, lng: 79.9607, corridors: ["colombo-galle"] },
  { name: "Negombo", lat: 7.2008, lng: 79.8737, corridors: ["colombo-negombo-airport"] },
  { name: "Katunayake", lat: 7.1696, lng: 79.8903, corridors: ["colombo-negombo-airport"] },
  { name: "Gampaha", lat: 7.0873, lng: 80.0144, corridors: ["colombo-kandy"] },
  { name: "Kegalle", lat: 7.2513, lng: 80.3464, corridors: ["colombo-kandy"] },
  { name: "Kandy", lat: 7.2906, lng: 80.6337, corridors: ["colombo-kandy", "kandy-nuwara-eliya"] },
  { name: "Peradeniya", lat: 7.2699, lng: 80.5938, corridors: ["colombo-kandy", "kandy-nuwara-eliya"] },
  { name: "Nuwara Eliya", lat: 6.9497, lng: 80.7891, corridors: ["kandy-nuwara-eliya"] },
  { name: "Hatton", lat: 6.8916, lng: 80.5955, corridors: ["kandy-nuwara-eliya"] },
  { name: "Galle", lat: 6.0535, lng: 80.221, corridors: ["colombo-galle", "southern-expressway"] },
  { name: "Matara", lat: 5.9549, lng: 80.555, corridors: ["colombo-galle", "southern-expressway"] },
  { name: "Hambantota", lat: 6.1429, lng: 81.1212, corridors: ["southern-expressway"] },
  { name: "Tangalle", lat: 6.024, lng: 80.7911, corridors: ["southern-expressway"] },
  { name: "Kurunegala", lat: 7.4863, lng: 80.3623, corridors: ["colombo-dambulla-anuradhapura", "colombo-kandy"] },
  { name: "Dambulla", lat: 7.8731, lng: 80.6517, corridors: ["colombo-dambulla-anuradhapura"] },
  { name: "Anuradhapura", lat: 8.3114, lng: 80.4037, corridors: ["colombo-dambulla-anuradhapura"] },
  { name: "Polonnaruwa", lat: 7.9403, lng: 81.0188, corridors: [] },
  { name: "Ratnapura", lat: 6.7056, lng: 80.3847, corridors: [] },
  { name: "Badulla", lat: 6.9934, lng: 81.055, corridors: [] },
  { name: "Ella", lat: 6.8667, lng: 81.0466, corridors: [] },
  { name: "Trincomalee", lat: 8.5874, lng: 81.2152, corridors: [] },
  { name: "Batticaloa", lat: 7.731, lng: 81.6747, corridors: [] },
  { name: "Jaffna", lat: 9.6615, lng: 80.0255, corridors: [] },
  { name: "Matale", lat: 7.4675, lng: 80.6234, corridors: ["colombo-dambulla-anuradhapura"] },
  { name: "Chilaw", lat: 7.5758, lng: 79.7953, corridors: [] },
  { name: "Puttalam", lat: 8.0362, lng: 79.8283, corridors: [] },
  { name: "Vavuniya", lat: 8.7514, lng: 80.4971, corridors: [] },
  { name: "Avissawella", lat: 6.9522, lng: 80.2126, corridors: [] },
];

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function slugify(str) {
  return String(str)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function deterministicUuid(seed) {
  const hash = crypto.createHash("sha256").update(`evmaplk:${seed}`).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

function inferCityAndCorridors(lat, lng, rawCity) {
  let nearest = SRI_LANKA_CITIES[0];
  let bestDist = Infinity;
  for (const c of SRI_LANKA_CITIES) {
    const d = haversineKm(lat, lng, c.lat, c.lng);
    if (d < bestDist) {
      bestDist = d;
      nearest = c;
    }
  }

  const cleanedCity = rawCity?.trim();
  const city = cleanedCity && cleanedCity.length >= 2 ? cleanedCity : nearest.name;
  const city_slug = slugify(city);

  // Assign corridors if within 18 km of a corridor hub city
  const matchedByName = SRI_LANKA_CITIES.find(
    (c) => slugify(c.name) === city_slug,
  );
  const corridors =
    matchedByName?.corridors ??
    (bestDist <= 18 ? nearest.corridors : []);

  return { city, city_slug, corridors };
}

function normalizeNetwork(raw, nameFallback = "") {
  const value = (raw || "").trim();
  const combined = `${value} ${nameFallback}`.toLowerCase();
  if (combined.includes("chargenet") || combined.includes("charge net") || combined.includes("chergenet")) return "chargeNET";
  if (combined.includes("volt charge") || combined.includes("voltcharge")) return "Volt Charge";
  if (combined.includes("leco")) return "LECO";
  if (combined.includes("ceb") || combined.includes("ceylon electricity") || combined.includes("electricity board")) return "CEB";
  if (combined.includes("ather")) return "Ather Grid";
  if (combined.includes("green frontiers")) return "Green Frontiers";
  if (combined.includes("spark ev")) return "Spark EV";
  if (combined.includes("ev lanka")) return "EV Lanka";
  if (combined.includes("vega")) return "Vega";
  if (combined.includes("genso")) return "Genso";
  if (!value) return "Independent";
  if (combined.includes("hotel") || combined.includes("villa") || combined.includes("resort")) {
    return "Hospitality";
  }
  return value.slice(0, 60);
}

function parseKw(raw, fallback) {
  if (!raw) return fallback;
  const match = String(raw).match(/(\d+(?:\.\d+)?)/);
  if (!match) return fallback;
  const val = Number(match[1]);
  if (!Number.isFinite(val) || val <= 0 || val > 500) return fallback;
  return val;
}

function parsePortCount(raw) {
  if (!raw || raw === "yes") return 1;
  const n = Number.parseInt(String(raw), 10);
  return Number.isFinite(n) && n > 0 && n <= 20 ? n : 1;
}

function extractOsmConnectors(tags, stationKey) {
  const connectors = [];
  const add = (type, power_kw, port_count, current_type) => {
    const existing = connectors.find(
      (c) => c.type === type && c.current_type === current_type,
    );
    if (existing) {
      existing.port_count = Math.max(existing.port_count, port_count);
      existing.power_kw = Math.max(existing.power_kw, power_kw);
      return;
    }
    connectors.push({
      id: deterministicUuid(`${stationKey}:conn:${type}:${connectors.length}`),
      type,
      power_kw,
      port_count,
      current_type,
    });
  };

  const ccsVal = tags["socket:type2_combo"] || tags["socket:ccs"];
  if (ccsVal && ccsVal !== "no" && ccsVal !== "0") {
    add(
      "CCS2",
      parseKw(tags["socket:type2_combo:output"] || tags["socket:ccs:output"], 50),
      parsePortCount(ccsVal),
      "DC",
    );
  }

  const chademoVal = tags["socket:chademo"];
  if (chademoVal && chademoVal !== "no" && chademoVal !== "0") {
    add(
      "CHAdeMO",
      parseKw(tags["socket:chademo:output"], 50),
      parsePortCount(chademoVal),
      "DC",
    );
  }

  const gbtVal = tags["socket:gbt_dc"] || tags["socket:gb_dc"] || tags["socket:gbt"];
  if (gbtVal && gbtVal !== "no" && gbtVal !== "0") {
    add(
      "GB/T",
      parseKw(tags["socket:gbt_dc:output"] || tags["socket:gbt:output"], 60),
      parsePortCount(gbtVal),
      "DC",
    );
  }

  const type2Val = tags["socket:type2"] || tags["socket:type2_cable"];
  if (type2Val && type2Val !== "no" && type2Val !== "0") {
    add(
      "Type 2",
      parseKw(tags["socket:type2:output"] || tags["socket:type2_cable:output"], 7.4),
      parsePortCount(type2Val),
      "AC",
    );
  }

  const wallVal =
    tags["socket:typeg"] ||
    tags["socket:bs1363"] ||
    tags["socket:schuko"] ||
    tags["socket:domestic"];
  if (wallVal && wallVal !== "no" && wallVal !== "0") {
    add("Wall Outlet (3.3kW)", 3.3, parsePortCount(wallVal), "AC");
  }

  if (
    connectors.length === 0 &&
    (tags.motorcycle === "yes" || tags.bicycle === "yes" || tags.moped === "yes") &&
    tags.motorcar === "no"
  ) {
    add("E-Bike / 3-Wheeler", 3.3, parsePortCount(tags.capacity), "AC");
  }

  // Fallback when OSM node doesn't list socket:* tags yet
  if (connectors.length === 0) {
    const desc = `${tags.name || ""} ${tags.operator || ""} ${tags.brand || ""} ${tags.description || ""} ${tags.note || ""}`.toLowerCase();
    if (desc.includes("ather")) {
      add("E-Bike / 3-Wheeler", 3.3, parsePortCount(tags.capacity), "AC");
    } else if (
      desc.includes("fast") ||
      desc.includes("rapid") ||
      desc.includes("dc") ||
      desc.includes("chargenet") ||
      desc.includes("chergenet")
    ) {
      add("CCS2", 30, 1, "DC");
      add("CHAdeMO", 30, 1, "DC");
    } else {
      add("Type 2", 7.4, parsePortCount(tags.capacity), "AC");
    }
  }

  return connectors;
}

async function fetchOsmStations() {
  let payload = null;
  let lastError = null;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      console.log(`Querying OpenStreetMap Overpass: ${endpoint} ...`);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "User-Agent": "PowerEVLK/0.1 (Sri Lanka EV Charging Directory)",
        },
        body: new URLSearchParams({ data: OVERPASS_QUERY }),
        signal: AbortSignal.timeout(25_000),
      });

      if (!res.ok) {
        console.warn(`  -> ${endpoint} returned HTTP ${res.status}, trying next mirror...`);
        lastError = new Error(`HTTP ${res.status} from ${endpoint}`);
        continue;
      }

      payload = await res.json();
      break;
    } catch (err) {
      console.warn(`  -> ${endpoint} failed (${err?.message || err}), trying next mirror...`);
      lastError = err;
    }
  }

  if (!payload || !Array.isArray(payload.elements)) {
    throw lastError || new Error("Overpass API returned no elements");
  }

  const stations = [];
  for (const el of payload.elements) {
    const lat = Number(el.lat ?? el.center?.lat);
    const lng = Number(el.lon ?? el.center?.lon);
    if (!isInsideSriLanka(lat, lng)) {
      continue;
    }

    const tags = el.tags || {};
    if (tags.access === "private" || tags.access === "no") {
      continue;
    }

    const rawCity =
      tags["addr:city"] ||
      tags["addr:town"] ||
      tags["addr:suburb"] ||
      tags["addr:village"];
    const { city, city_slug, corridors } = inferCityAndCorridors(lat, lng, rawCity);
    const rawName = tags.name || tags["name:en"] || tags.brand || tags.operator;
    const network = normalizeNetwork(
      tags.network || tags.operator || tags.brand,
      rawName || "",
    );
    const name = rawName
      ? rawName.trim()
      : `${network !== "Independent" ? `${network} ` : ""}EV Charging Station — ${city}`;

    const addrParts = [
      tags["addr:housenumber"],
      tags["addr:street"],
      tags["addr:suburb"],
      city,
    ].filter(Boolean);
    const address =
      addrParts.length > 0 ? addrParts.join(", ") : `${city}, Sri Lanka`;

    const osmKey = `osm-${el.type}-${el.id}`;
    const slug = slugify(`${name}-${city}-${el.id}`).slice(0, 96);
    const connectors = extractOsmConnectors(tags, osmKey);

    const amenities = [];
    if (tags.fee === "no") amenities.push("Free Charging");
    if (tags.covered === "yes") amenities.push("Covered");
    if (tags.authentication === "none") amenities.push("No App Required");

    const metadata = {
      source: "OpenStreetMap",
      sourceRef: `${el.type}/${el.id}`,
      ...(amenities.length > 0 ? { amenities } : {}),
      ...(tags.phone || tags["contact:phone"]
        ? { phone: tags.phone || tags["contact:phone"] }
        : {}),
      ...(tags.description || tags.note
        ? { parkingNotes: tags.description || tags.note }
        : {}),
      ...(tags.fee === "yes" && tags.charge ? { pricingNote: tags.charge } : {}),
    };

    stations.push({
      id: deterministicUuid(osmKey),
      slug,
      name,
      network,
      city,
      city_slug,
      corridors,
      address,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      google_maps_url: `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`,
      is_24_hours: tags.opening_hours === "24/7",
      current_status: "unknown",
      last_verified_at: null,
      metadata,
      connectors,
    });
  }

  console.log(`Fetched ${stations.length} public Sri Lanka stations from OpenStreetMap.`);
  return stations;
}

function mapOcmConnectorType(connTypeId, title) {
  const lower = (title || "").toLowerCase();
  if (connTypeId === 33 || lower.includes("ccs")) return { type: "CCS2", current: "DC", fallbackKw: 50 };
  if (connTypeId === 2 || lower.includes("chademo")) return { type: "CHAdeMO", current: "DC", fallbackKw: 50 };
  if (connTypeId === 1040 || connTypeId === 1038 || lower.includes("gb/t")) return { type: "GB/T", current: "DC", fallbackKw: 60 };
  if (connTypeId === 25 || connTypeId === 1036 || lower.includes("type 2")) return { type: "Type 2", current: "AC", fallbackKw: 7.4 };
  if (connTypeId === 3 || connTypeId === 28 || lower.includes("bs1363") || lower.includes("3-pin") || lower.includes("wall")) {
    return { type: "Wall Outlet (3.3kW)", current: "AC", fallbackKw: 3.3 };
  }
  return { type: "Type 2", current: "AC", fallbackKw: 7.4 };
}

async function fetchOcmStations() {
  const apiKey = process.env.OPENCHARGEMAP_API_KEY;
  if (!apiKey) {
    console.log(
      "Skipping Open Charge Map (set OPENCHARGEMAP_API_KEY in .env.local to include OCM stations).",
    );
    return [];
  }

  const url =
    "https://api.openchargemap.io/v3/poi/?countrycode=LK&maxresults=500&compact=false&verbose=false";
  console.log("Querying Open Charge Map API (countrycode=LK) ...");
  const res = await fetch(url, {
    headers: {
      "X-API-Key": apiKey,
      "User-Agent": "PowerEVLK/0.1",
    },
  });

  if (!res.ok) {
    throw new Error(`Open Charge Map API failed with HTTP ${res.status}`);
  }

  const rows = await res.json();
  const stations = [];

  for (const poi of rows) {
    const info = poi.AddressInfo;
    if (!info) continue;
    const lat = Number(info.Latitude);
    const lng = Number(info.Longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 5.5 || lat > 10.2 || lng < 79.2 || lng > 82.2) {
      continue;
    }

    const { city, city_slug, corridors } = inferCityAndCorridors(
      lat,
      lng,
      info.Town || info.StateOrProvince,
    );
    const network = normalizeNetwork(poi.OperatorInfo?.Title);
    const name = (info.Title || `${network} EV Station — ${city}`).trim();
    const address = [info.AddressLine1, info.AddressLine2, city]
      .filter(Boolean)
      .join(", ");

    const ocmKey = `ocm-${poi.ID}`;
    const slug = slugify(`${name}-${city}-ocm-${poi.ID}`).slice(0, 96);

    const connectors = [];
    for (const conn of poi.Connections || []) {
      const mapped = mapOcmConnectorType(
        conn.ConnectionTypeID,
        conn.ConnectionType?.Title,
      );
      const powerKw = Number(conn.PowerKW) > 0 ? Number(conn.PowerKW) : mapped.fallbackKw;
      const currentType =
        conn.CurrentTypeID === 30 ? "DC" : conn.CurrentTypeID === 10 || conn.CurrentTypeID === 20 ? "AC" : mapped.current;
      connectors.push({
        id: deterministicUuid(`${ocmKey}:conn:${connectors.length}`),
        type: mapped.type,
        power_kw: powerKw,
        port_count: Number(conn.Quantity) > 0 ? Number(conn.Quantity) : 1,
        current_type: currentType,
      });
    }

    if (connectors.length === 0) {
      connectors.push({
        id: deterministicUuid(`${ocmKey}:conn:default`),
        type: "Type 2",
        power_kw: 7.4,
        port_count: 1,
        current_type: "AC",
      });
    }

    stations.push({
      id: deterministicUuid(ocmKey),
      slug,
      name,
      network,
      city,
      city_slug,
      corridors,
      address: address || `${city}, Sri Lanka`,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      google_maps_url: `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`,
      is_24_hours: Boolean(info.AccessComments?.toLowerCase().includes("24")),
      current_status: "unknown",
      last_verified_at: null,
      metadata: {
        source: "Open Charge Map",
        sourceRef: `OCM-${poi.ID}`,
        ...(info.ContactTelephone1 ? { phone: info.ContactTelephone1 } : {}),
        ...(info.AccessComments ? { parkingNotes: info.AccessComments } : {}),
        ...(poi.UsageCost ? { pricingNote: poi.UsageCost } : {}),
      },
      connectors,
    });
  }

  console.log(`Fetched ${stations.length} Sri Lanka stations from Open Charge Map.`);
  return stations;
}

function deduplicateStations(all) {
  const kept = [];
  const usedSlugs = new Set();

  for (const candidate of all) {
    // Skip if within 80 meters of an already accepted station (OCM preferred over OSM if both exist)
    const duplicate = kept.find(
      (existing) => haversineKm(existing.lat, existing.lng, candidate.lat, candidate.lng) < 0.08,
    );
    if (duplicate) continue;

    let finalSlug = candidate.slug;
    let suffix = 2;
    while (usedSlugs.has(finalSlug)) {
      finalSlug = `${candidate.slug.slice(0, 90)}-${suffix++}`;
    }
    usedSlugs.add(finalSlug);

    kept.push({ ...candidate, slug: finalSlug });
  }

  return kept;
}

function sqlLiteral(val) {
  if (val === null || val === undefined) return "NULL";
  return `'${String(val).replace(/'/g, "''")}'`;
}

function generateSql(stations) {
  const lines = [
    "-- ============================================================================",
    `-- PowerEVLK Imported Sri Lanka EV Charging Stations (${stations.length} stations)`,
    `-- Generated: ${new Date().toISOString()}`,
    "-- Sources: OpenStreetMap contributors (ODbL) / Open Charge Map (CC BY 4.0)",
    "-- Safe to re-run (uses ON CONFLICT (slug) DO NOTHING)",
    "-- ============================================================================",
    "",
  ];

  for (const s of stations) {
    const corridorsSql =
      s.corridors.length > 0
        ? `ARRAY[${s.corridors.map(sqlLiteral).join(", ")}]`
        : `ARRAY[]::text[]`;

    lines.push(
      `INSERT INTO public.stations (id, slug, name, network, city, city_slug, corridors, address, lat, lng, google_maps_url, is_24_hours, is_verified, current_status, last_verified_at, metadata) VALUES (${sqlLiteral(s.id)}, ${sqlLiteral(s.slug)}, ${sqlLiteral(s.name)}, ${sqlLiteral(s.network)}, ${sqlLiteral(s.city)}, ${sqlLiteral(s.city_slug)}, ${corridorsSql}, ${sqlLiteral(s.address)}, ${s.lat}, ${s.lng}, ${sqlLiteral(s.google_maps_url)}, ${s.is_24_hours}, true, 'unknown', NULL, ${sqlLiteral(JSON.stringify(s.metadata))}::jsonb) ON CONFLICT (slug) DO NOTHING;`,
    );

    for (const c of s.connectors) {
      lines.push(
        `INSERT INTO public.connectors (id, station_id, type, power_kw, port_count, current_type) SELECT ${sqlLiteral(c.id)}, s.id, ${sqlLiteral(c.type)}::public.connector_type, ${Number(c.power_kw).toFixed(2)}, ${c.port_count}, ${sqlLiteral(c.current_type)} FROM public.stations s WHERE s.slug = ${sqlLiteral(s.slug)} ON CONFLICT (id) DO NOTHING;`,
      );
    }
    lines.push("");
  }

  return lines.join("\n");
}

async function pushToSupabase(stations) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set to use --push-supabase",
    );
  }

  const { createClient } = await import("@supabase/supabase-js");
  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });

  const stationRows = stations.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    network: s.network,
    city: s.city,
    city_slug: s.city_slug,
    corridors: s.corridors,
    address: s.address,
    lat: s.lat,
    lng: s.lng,
    google_maps_url: s.google_maps_url,
    is_24_hours: s.is_24_hours,
    is_verified: true,
    metadata: s.metadata,
  }));

  const { error: stationErr } = await supabase
    .from("stations")
    .upsert(stationRows, { onConflict: "slug", ignoreDuplicates: true });

  if (stationErr) {
    throw new Error(`Supabase station upsert failed: ${stationErr.message}`);
  }

  const connectorRows = stations.flatMap((s) =>
    s.connectors.map((c) => ({
      id: c.id,
      station_id: s.id,
      type: c.type,
      power_kw: c.power_kw,
      port_count: c.port_count,
      current_type: c.current_type,
    })),
  );

  const { error: connErr } = await supabase
    .from("connectors")
    .upsert(connectorRows, { onConflict: "id", ignoreDuplicates: true });

  if (connErr) {
    throw new Error(`Supabase connector upsert failed: ${connErr.message}`);
  }

  console.log(`Synced ${stationRows.length} stations and ${connectorRows.length} connectors to Supabase.`);
}

function normalizeExistingRecord(station) {
  const network = normalizeNetwork(station.network, station.name);
  const combined = `${station.name} ${station.network} ${station.metadata?.parkingNotes || ""}`.toLowerCase();

  let connectors = station.connectors;
  if (combined.includes("ather")) {
    connectors = [
      {
        id: deterministicUuid(`${station.slug}:ather-ebike`),
        type: "E-Bike / 3-Wheeler",
        power_kw: 3.3,
        port_count: 1,
        current_type: "AC",
      },
    ];
  } else if (
    (combined.includes("rapid") || combined.includes("fast") || combined.includes("chergenet")) &&
    connectors.length === 1 &&
    connectors[0].type === "Type 2"
  ) {
    connectors = [
      {
        id: deterministicUuid(`${station.slug}:dc-ccs2`),
        type: "CCS2",
        power_kw: 30,
        port_count: 1,
        current_type: "DC",
      },
      {
        id: deterministicUuid(`${station.slug}:dc-chademo`),
        type: "CHAdeMO",
        power_kw: 30,
        port_count: 1,
        current_type: "DC",
      },
    ];
  }

  return {
    ...station,
    network,
    connectors,
  };
}

async function main() {
  let merged;
  if (process.argv.includes("--reprocess") && fs.existsSync(OUTPUT_JSON)) {
    const existing = JSON.parse(fs.readFileSync(OUTPUT_JSON, "utf8"));
    merged = deduplicateStations(existing.map(normalizeExistingRecord));
    console.log(`Reprocessed ${merged.length} existing imported stations locally.`);
  } else {
    // Prefer OCM first when available (richer connector metadata), then fill with OSM
    const [ocmStations, osmStations] = await Promise.all([
      fetchOcmStations(),
      fetchOsmStations(),
    ]);
    merged = deduplicateStations([...ocmStations, ...osmStations]);
  }

  fs.mkdirSync(path.dirname(OUTPUT_JSON), { recursive: true });
  fs.writeFileSync(OUTPUT_JSON, JSON.stringify(merged, null, 2) + "\n", "utf8");
  fs.writeFileSync(OUTPUT_SQL, generateSql(merged), "utf8");

  console.log(`Wrote ${merged.length} real Sri Lanka stations to:`);
  console.log(`  - ${path.relative(ROOT, OUTPUT_JSON)}`);
  console.log(`  - ${path.relative(ROOT, OUTPUT_SQL)}`);

  if (process.argv.includes("--push-supabase")) {
    await pushToSupabase(merged);
  }
}

main().catch((err) => {
  console.error("Station sync failed:", err);
  process.exit(1);
});
