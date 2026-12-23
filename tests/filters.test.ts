import { describe, expect, it } from "vitest";
import { INITIAL_SEED_STATIONS } from "@/lib/data/seed-stations";
import { DEFAULT_FILTERS, filterStations } from "@/lib/filters";

describe("station client-side filtering", () => {
  it("filters by search query across city, name, and network", () => {
    const kandy = filterStations(INITIAL_SEED_STATIONS, {
      ...DEFAULT_FILTERS,
      search: "kandy",
    });
    expect(kandy.length).toBeGreaterThanOrEqual(2);
    expect(kandy.every((s) => `${s.name} ${s.city} ${s.address}`.toLowerCase().includes("kandy"))).toBe(true);
  });

  it("filters by connector type chips", () => {
    const gbt = filterStations(INITIAL_SEED_STATIONS, {
      ...DEFAULT_FILTERS,
      connectors: ["GB/T"],
    });
    expect(gbt.length).toBeGreaterThan(0);
    expect(gbt.every((s) => s.connectors.some((c) => c.type === "GB/T"))).toBe(true);
  });

  it("combines DC Fast, 24/7, and Working Now filters accurately", () => {
    const result = filterStations(INITIAL_SEED_STATIONS, {
      ...DEFAULT_FILTERS,
      dcFastOnly: true,
      only24Hours: true,
      workingNowOnly: true,
    });
    expect(result.length).toBeGreaterThan(0);
    for (const s of result) {
      expect(s.is_24_hours).toBe(true);
      expect(s.connectors.some((c) => c.current_type === "DC")).toBe(true);
      expect(s.current_status).toBe("working");
    }
  });

  it("filters by network cleanly", () => {
    const leco = filterStations(INITIAL_SEED_STATIONS, {
      ...DEFAULT_FILTERS,
      network: "LECO",
    });
    expect(leco.length).toBe(1);
    expect(leco[0].network).toBe("LECO");
  });
});
