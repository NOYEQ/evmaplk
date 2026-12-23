import { describe, expect, it } from "vitest";
import { formatDistanceKm, haversineDistanceKm, slugify } from "@/lib/geo";

describe("geo utilities", () => {
  it("computes Colombo to Kandy straight-line distance accurately (~95 km)", () => {
    const km = haversineDistanceKm(6.9271, 79.8612, 7.2906, 80.6337);
    expect(km).toBeGreaterThan(90);
    expect(km).toBeLessThan(100);
  });

  it("formats distances cleanly for meters and kilometers", () => {
    expect(formatDistanceKm(0.42)).toBe("420 m");
    expect(formatDistanceKm(3.46)).toBe("3.5 km");
    expect(formatDistanceKm(48.7)).toBe("49 km");
  });

  it("normalizes city and station slugs", () => {
    expect(slugify("Nuwara Eliya")).toBe("nuwara-eliya");
    expect(slugify("  chargeNET Kandy (City Hub)! ")).toBe("chargenet-kandy-city-hub");
  });
});
