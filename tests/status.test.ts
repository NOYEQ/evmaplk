import { describe, expect, it } from "vitest";
import { formatRelativeTime, getStatusDisplay } from "@/lib/status";

describe("status decay logic", () => {
  const now = new Date("2026-12-24T12:00:00.000Z");

  it("marks reports under 4 hours as high confidence", () => {
    const verifiedAt = new Date(now.getTime() - 3 * 60 * 60 * 1000 - 59 * 60 * 1000).toISOString();
    const res = getStatusDisplay("working", verifiedAt, now);

    expect(res.confidence).toBe("high");
    expect(res.effectiveStatus).toBe("working");
    expect(res.label).toBe("Working");
    expect(res.pinColor).toBe("#059669");
  });

  it("marks reports between 4 and 24 hours as medium confidence", () => {
    const verifiedAt = new Date(now.getTime() - 4 * 60 * 60 * 1000 - 60 * 1000).toISOString();
    const res = getStatusDisplay("queue", verifiedAt, now);

    expect(res.confidence).toBe("medium");
    expect(res.effectiveStatus).toBe("queue");
    expect(res.verifiedText).toBe("Verified 4h ago");
  });

  it("decays reports 24 hours or older to unverified (low confidence)", () => {
    const verifiedAt = new Date(now.getTime() - 24 * 60 * 60 * 1000 - 60 * 1000).toISOString();
    const res = getStatusDisplay("working", verifiedAt, now);

    expect(res.confidence).toBe("low");
    expect(res.effectiveStatus).toBe("unknown");
    expect(res.label).toBe("Unverified recently");
    expect(res.pinColor).toBe("#64748b");
  });

  it("handles null verification timestamp cleanly", () => {
    const res = getStatusDisplay("unknown", null, now);
    expect(res.confidence).toBe("low");
    expect(res.effectiveStatus).toBe("unknown");
    expect(res.verifiedText).toBe("No recent check-ins");
  });

  it("formats relative timestamps concisely", () => {
    expect(formatRelativeTime(new Date(now.getTime() - 30_000).toISOString(), now)).toBe("Just now");
    expect(formatRelativeTime(new Date(now.getTime() - 18 * 60_000).toISOString(), now)).toBe("18m ago");
    expect(formatRelativeTime(new Date(now.getTime() - 5 * 3_600_000).toISOString(), now)).toBe("5h ago");
    expect(formatRelativeTime(new Date(now.getTime() - 3 * 86_400_000).toISOString(), now)).toBe("3d ago");
  });
});
