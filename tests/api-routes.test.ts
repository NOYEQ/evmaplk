import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock next/cache revalidatePath since route handlers run outside Next request lifecycle in Vitest
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { GET as getHealth } from "@/app/api/health/route";
import { GET as getStations } from "@/app/api/stations/route";
import { GET as getStationCheckIns } from "@/app/api/stations/[slug]/check-ins/route";
import { POST as postCheckIn } from "@/app/api/check-ins/route";
import { POST as postSubmission } from "@/app/api/submissions/route";
import {
  GET as getAdminSubmissions,
  POST as postAdminModerate,
} from "@/app/api/admin/submissions/route";

describe("PowerEVLK API Route Handlers (mock mode)", () => {
  beforeEach(() => {
    process.env.USE_MOCK_DATA = "true";
    process.env.IP_HASH_SECRET = "test-secret-key";
    process.env.ADMIN_SECRET = "test-admin-secret";
    delete process.env.TURNSTILE_SECRET_KEY;
  });

  it("GET /api/health returns 200 ok with no-store header", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    const json = (await res.json()) as { status: string; stationCount: number };
    expect(json.status).toBe("ok");
    expect(json.stationCount).toBeGreaterThanOrEqual(17);
  });

  it("GET /api/stations returns verified stations with s-maxage cache header", async () => {
    const res = await getStations();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("s-maxage=60");
    const json = (await res.json()) as { count: number; stations: unknown[] };
    expect(json.count).toBeGreaterThanOrEqual(17);
    expect(json.stations.length).toBe(json.count);
  });

  it("POST /api/check-ins validates input, records check-in, and enforces 1/hr/device rate limit", async () => {
    const badReq = new Request("http://localhost/api/check-ins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stationId: "not-a-uuid", status: "working" }),
    });
    const badRes = await postCheckIn(badReq);
    expect(badRes.status).toBe(400);

    const goodReq = new Request("http://localhost/api/check-ins", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "203.0.113.10",
      },
      body: JSON.stringify({
        stationId: "10000000-0000-4000-8000-000000000001",
        status: "working",
        note: "Integration test verified 55kW CCS2",
        deviceId: "vitest-device-abc123",
      }),
    });
    const goodRes = await postCheckIn(goodReq);
    expect(goodRes.status).toBe(201);
    const goodJson = (await goodRes.json()) as { ok: boolean; stationSlug: string };
    expect(goodJson.ok).toBe(true);
    expect(goodJson.stationSlug).toBe("chargenet-colombo-liberty-plaza");

    // Verify new check-in appears in station check-ins endpoint
    const ciRes = await getStationCheckIns(
      new Request("http://localhost/api/stations/chargenet-colombo-liberty-plaza/check-ins"),
      { params: Promise.resolve({ slug: "chargenet-colombo-liberty-plaza" }) },
    );
    expect(ciRes.status).toBe(200);
    const ciJson = (await ciRes.json()) as { checkIns: Array<{ note: string | null }> };
    expect(ciJson.checkIns[0]?.note).toBe("Integration test verified 55kW CCS2");

    // Second check-in from same device within 1 hour should be 429 rate limited
    const dupReq = new Request("http://localhost/api/check-ins", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "203.0.113.10",
      },
      body: JSON.stringify({
        stationId: "10000000-0000-4000-8000-000000000001",
        status: "queue",
        deviceId: "vitest-device-abc123",
      }),
    });
    const dupRes = await postCheckIn(dupReq);
    expect(dupRes.status).toBe(429);
  });

  it("POST /api/submissions and /api/admin/submissions support end-to-end host approval", async () => {
    // Reject unauthorized admin read
    const unauthRes = await getAdminSubmissions(
      new Request("http://localhost/api/admin/submissions"),
    );
    expect(unauthRes.status).toBe(401);

    // Submit a valid new station in Sri Lanka
    const subReq = new Request("http://localhost/api/submissions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "203.0.113.42",
      },
      body: JSON.stringify({
        name: "Mirissa Surf Eco Villa",
        network: "Hospitality",
        city: "Mirissa",
        address: "Bandaramulla Road, Mirissa",
        lat: 5.9483,
        lng: 80.4716,
        connectorSummary: "1x Type 2 (7.4kW), 1x 13A Wall Outlet",
        contactPhone: "+94 77 555 0199",
      }),
    });
    const subRes = await postSubmission(subReq);
    expect(subRes.status).toBe(201);
    const subJson = (await subRes.json()) as { ok: boolean; id: string };
    expect(subJson.ok).toBe(true);

    // Admin lists submissions
    const listRes = await getAdminSubmissions(
      new Request("http://localhost/api/admin/submissions", {
        headers: { "x-admin-secret": "test-admin-secret" },
      }),
    );
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      submissions: Array<{ id: string; review_status: string }>;
    };
    expect(listJson.submissions.some((s) => s.id === subJson.id)).toBe(true);

    // Admin approves submission
    const approveRes = await postAdminModerate(
      new Request("http://localhost/api/admin/submissions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-secret": "test-admin-secret",
        },
        body: JSON.stringify({
          submissionId: subJson.id,
          action: "approve",
          slug: "mirissa-surf-eco-villa",
          corridors: ["colombo-galle"],
          is24Hours: false,
        }),
      }),
    );
    expect(approveRes.status).toBe(200);
    const approveJson = (await approveRes.json()) as { ok: boolean; stationId: string };
    expect(approveJson.ok).toBe(true);
    expect(approveJson.stationId).toBeTruthy();
  });
});
