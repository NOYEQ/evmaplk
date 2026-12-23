import { describe, expect, it } from "vitest";
import { checkInInputSchema, submissionInputSchema } from "@/lib/validation";

describe("validation schemas", () => {
  it("accepts a valid check-in payload", () => {
    const parsed = checkInInputSchema.safeParse({
      stationId: "10000000-0000-4000-8000-000000000001",
      status: "working",
      note: "  CCS2 pulling 55kW cleanly. ",
      turnstileToken: "",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.note).toBe("CCS2 pulling 55kW cleanly.");
    }
  });

  it("rejects check-in notes longer than 280 chars", () => {
    const parsed = checkInInputSchema.safeParse({
      stationId: "10000000-0000-4000-8000-000000000001",
      status: "offline",
      note: "x".repeat(281),
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects host submissions with coordinates outside Sri Lanka", () => {
    const parsed = submissionInputSchema.safeParse({
      name: "London Test Charger",
      network: "Independent",
      city: "London",
      address: "10 Downing Street",
      lat: 51.5034,
      lng: -0.1276,
      connectorSummary: "1x Type 2 7kW",
    });
    expect(parsed.success).toBe(false);
  });

  it("accepts valid Sri Lanka host submissions", () => {
    const parsed = submissionInputSchema.safeParse({
      name: "Ella Hilltop Eco Lodge",
      network: "Hospitality",
      city: "Ella",
      address: "Passara Road, Ella",
      lat: 6.8667,
      lng: 81.0466,
      connectorSummary: "1x Type 2 (7.4kW), 2x 13A Wall Outlet",
      contactPhone: "+94 77 123 4567",
    });
    expect(parsed.success).toBe(true);
  });
});
