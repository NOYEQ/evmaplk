import crypto from "node:crypto";
import importedStationsRaw from "@/lib/data/imported-stations.json";
import {
  INITIAL_SEED_CHECK_INS,
  INITIAL_SEED_STATIONS,
  INITIAL_SEED_SUBMISSIONS,
} from "@/lib/data/seed-stations";
import { haversineDistanceKm, slugify } from "@/lib/geo";
import type {
  CheckIn,
  Station,
  StationStatus,
  StationSubmission,
} from "@/types/station";

function buildMergedMockStations(): Station[] {
  const merged: Station[] = structuredClone(INITIAL_SEED_STATIONS);
  const imported = importedStationsRaw as unknown as Station[];

  for (const candidate of imported) {
    const isNearExisting = merged.some(
      (existing) =>
        existing.slug === candidate.slug ||
        haversineDistanceKm(
          existing.lat,
          existing.lng,
          candidate.lat,
          candidate.lng,
        ) < 0.12,
    );
    if (!isNearExisting) {
      merged.push(structuredClone(candidate));
    }
  }

  return merged;
}

interface MockCheckInRecord extends CheckIn {
  ip_hash?: string;
  device_hash?: string;
}

interface MockSubmissionRecord extends StationSubmission {
  ip_hash?: string;
}

interface MockDatabase {
  stations: Station[];
  checkIns: MockCheckInRecord[];
  submissions: MockSubmissionRecord[];
}

const globalForMock = globalThis as typeof globalThis & {
  __evmaplkMockDb?: MockDatabase;
};

function getMockDb(): MockDatabase {
  if (!globalForMock.__evmaplkMockDb) {
    globalForMock.__evmaplkMockDb = {
      stations: buildMergedMockStations(),
      checkIns: structuredClone(INITIAL_SEED_CHECK_INS),
      submissions: structuredClone(INITIAL_SEED_SUBMISSIONS),
    };
  }
  return globalForMock.__evmaplkMockDb;
}

export function mockGetAllStations(): Station[] {
  return structuredClone(getMockDb().stations);
}

export function mockGetCheckInsByStationId(
  stationId: string,
  limit = 20,
): CheckIn[] {
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  return getMockDb()
    .checkIns.filter(
      (ci) =>
        ci.station_id === stationId &&
        new Date(ci.created_at).getTime() >= thirtyDaysAgo,
    )
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
    .slice(0, limit)
    .map(({ id, station_id, status, note, created_at }) => ({
      id,
      station_id,
      status,
      note,
      created_at,
    }));
}

export function mockSubmitCheckIn(params: {
  stationId: string;
  status: Exclude<StationStatus, "unknown">;
  note?: string;
  ipHash: string;
  deviceHash?: string;
}):
  | {
      ok: true;
      checkIn: CheckIn;
      stationSlug: string;
      status: Exclude<StationStatus, "unknown">;
      verifiedAt: string;
    }
  | {
      ok: false;
      error: "STATION_NOT_FOUND" | "RATE_LIMITED_DEVICE" | "RATE_LIMITED_IP";
    } {
  const db = getMockDb();
  const station = db.stations.find((s) => s.id === params.stationId);
  if (!station) {
    return { ok: false, error: "STATION_NOT_FOUND" };
  }

  const oneHourAgo = Date.now() - 60 * 60 * 1000;

  if (params.deviceHash) {
    const deviceCount = db.checkIns.filter(
      (ci) =>
        ci.station_id === params.stationId &&
        ci.device_hash === params.deviceHash &&
        new Date(ci.created_at).getTime() >= oneHourAgo,
    ).length;

    if (deviceCount >= 1) {
      return { ok: false, error: "RATE_LIMITED_DEVICE" };
    }
  }

  const ipCount = db.checkIns.filter(
    (ci) =>
      ci.station_id === params.stationId &&
      ci.ip_hash === params.ipHash &&
      new Date(ci.created_at).getTime() >= oneHourAgo,
  ).length;

  if (ipCount >= 3) {
    return { ok: false, error: "RATE_LIMITED_IP" };
  }

  const nowIso = new Date().toISOString();
  const record: MockCheckInRecord = {
    id: crypto.randomUUID(),
    station_id: params.stationId,
    status: params.status,
    note: params.note ?? null,
    ip_hash: params.ipHash,
    device_hash: params.deviceHash,
    created_at: nowIso,
  };

  db.checkIns.unshift(record);
  station.current_status = params.status;
  station.last_verified_at = nowIso;

  return {
    ok: true,
    checkIn: {
      id: record.id,
      station_id: record.station_id,
      status: record.status,
      note: record.note,
      created_at: record.created_at,
    },
    stationSlug: station.slug,
    status: params.status,
    verifiedAt: nowIso,
  };
}

export function mockCreateSubmission(params: {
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
}): { ok: true; id: string } | { ok: false; error: "RATE_LIMITED_DAILY" } {
  const db = getMockDb();
  const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const recentCount = db.submissions.filter(
    (s) =>
      s.ip_hash === params.ipHash &&
      new Date(s.created_at).getTime() >= oneDayAgo,
  ).length;

  if (recentCount >= 5) {
    return { ok: false, error: "RATE_LIMITED_DAILY" };
  }

  const record: MockSubmissionRecord = {
    id: crypto.randomUUID(),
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
    review_status: "pending",
    reviewed_at: null,
    created_at: new Date().toISOString(),
  };

  db.submissions.unshift(record);
  return { ok: true, id: record.id };
}

export function mockListSubmissions(): StationSubmission[] {
  return getMockDb()
    .submissions.map(
      ({
        id,
        name,
        network,
        city,
        address,
        lat,
        lng,
        connector_summary,
        contact_phone,
        notes,
        review_status,
        reviewed_at,
        created_at,
      }) => ({
        id,
        name,
        network,
        city,
        address,
        lat,
        lng,
        connector_summary,
        contact_phone,
        notes,
        review_status,
        reviewed_at,
        created_at,
      }),
    )
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
}

export function mockModerateSubmission(params: {
  submissionId: string;
  action: "approve" | "reject";
  slug?: string;
  corridors?: string[];
  is24Hours?: boolean;
}): { ok: true; stationId?: string } | { ok: false; error: string } {
  const db = getMockDb();
  const submission = db.submissions.find((s) => s.id === params.submissionId);
  if (!submission) {
    return { ok: false, error: "Submission not found" };
  }
  if (submission.review_status !== "pending") {
    return { ok: false, error: "Submission has already been reviewed" };
  }

  const nowIso = new Date().toISOString();

  if (params.action === "reject") {
    submission.review_status = "rejected";
    submission.reviewed_at = nowIso;
    return { ok: true };
  }

  const finalSlug =
    params.slug || slugify(`${submission.city}-${submission.name}`);

  if (db.stations.some((s) => s.slug === finalSlug)) {
    return { ok: false, error: "A station with this slug already exists" };
  }

  const newStation: Station = {
    id: crypto.randomUUID(),
    slug: finalSlug,
    name: submission.name,
    network: submission.network,
    city: submission.city,
    city_slug: slugify(submission.city),
    corridors: params.corridors ?? [],
    address: submission.address,
    lat: submission.lat,
    lng: submission.lng,
    google_maps_url: `https://www.google.com/maps/search/?api=1&query=${submission.lat},${submission.lng}`,
    is_24_hours: Boolean(params.is24Hours),
    current_status: "unknown",
    last_verified_at: null,
    metadata: {
      connectorSummaryRaw: submission.connector_summary,
      phone: submission.contact_phone ?? undefined,
      parkingNotes: submission.notes ?? undefined,
    },
    connectors: [
      {
        id: crypto.randomUUID(),
        type: "Type 2",
        power_kw: 7.4,
        port_count: 1,
        current_type: "AC",
      },
    ],
  };

  db.stations.push(newStation);
  submission.review_status = "approved";
  submission.reviewed_at = nowIso;

  return { ok: true, stationId: newStation.id };
}
