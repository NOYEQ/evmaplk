import type { StationStatus } from "@/types/station";

export type StatusConfidence = "high" | "medium" | "low";

export interface StatusDisplay {
  effectiveStatus: StationStatus;
  rawStatus: StationStatus;
  confidence: StatusConfidence;
  label: string;
  shortLabel: string;
  verifiedText: string;
  pinColor: string;
  badgeClasses: string;
  dotClasses: string;
}

const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export function formatRelativeTime(
  isoTimestamp: string | null | undefined,
  now: Date = new Date(),
): string {
  if (!isoTimestamp) return "Never verified";
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return "Never verified";

  const diffMs = Math.max(0, now.getTime() - parsed.getTime());
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;

  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

const STATUS_LABELS: Record<StationStatus, { label: string; shortLabel: string }> = {
  working: { label: "Working", shortLabel: "Working" },
  queue: { label: "Queue", shortLabel: "Queue" },
  offline: { label: "Offline", shortLabel: "Offline" },
  blocked: { label: "Blocked", shortLabel: "Blocked" },
  unknown: { label: "Unverified recently", shortLabel: "Unverified" },
};

export function getStatusDisplay(
  rawStatus: StationStatus,
  lastVerifiedAt: string | null | undefined,
  now: Date = new Date(),
): StatusDisplay {
  const verifiedRelative = formatRelativeTime(lastVerifiedAt, now);

  if (!lastVerifiedAt || rawStatus === "unknown") {
    return {
      effectiveStatus: "unknown",
      rawStatus,
      confidence: "low",
      label: "Unverified recently",
      shortLabel: "Unverified",
      verifiedText: lastVerifiedAt ? `Last report ${verifiedRelative}` : "No recent check-ins",
      pinColor: "#64748b",
      badgeClasses:
        "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
      dotClasses: "bg-slate-500",
    };
  }

  const parsed = new Date(lastVerifiedAt);
  const ageMs = Number.isNaN(parsed.getTime())
    ? Number.POSITIVE_INFINITY
    : Math.max(0, now.getTime() - parsed.getTime());

  if (ageMs >= TWENTY_FOUR_HOURS_MS) {
    return {
      effectiveStatus: "unknown",
      rawStatus,
      confidence: "low",
      label: "Unverified recently",
      shortLabel: "Unverified",
      verifiedText: `Last report ${verifiedRelative}`,
      pinColor: "#64748b",
      badgeClasses:
        "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
      dotClasses: "bg-slate-500",
    };
  }

  const isHigh = ageMs < FOUR_HOURS_MS;
  const confidence: StatusConfidence = isHigh ? "high" : "medium";
  const { label, shortLabel } = STATUS_LABELS[rawStatus];
  const verifiedText = `Verified ${verifiedRelative}`;

  if (rawStatus === "working") {
    return {
      effectiveStatus: "working",
      rawStatus,
      confidence,
      label,
      shortLabel,
      verifiedText,
      pinColor: isHigh ? "#059669" : "#34d399",
      badgeClasses: isHigh
        ? "bg-emerald-600 text-white border-emerald-700"
        : "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
      dotClasses: isHigh ? "bg-emerald-500" : "bg-emerald-400",
    };
  }

  if (rawStatus === "queue") {
    return {
      effectiveStatus: "queue",
      rawStatus,
      confidence,
      label,
      shortLabel,
      verifiedText,
      pinColor: isHigh ? "#d97706" : "#fbbf24",
      badgeClasses: isHigh
        ? "bg-amber-500 text-slate-950 border-amber-600"
        : "bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
      dotClasses: isHigh ? "bg-amber-500" : "bg-amber-400",
    };
  }

  // offline or blocked
  return {
    effectiveStatus: rawStatus,
    rawStatus,
    confidence,
    label,
    shortLabel,
    verifiedText,
    pinColor: isHigh ? "#dc2626" : "#f87171",
    badgeClasses: isHigh
      ? "bg-rose-600 text-white border-rose-700"
      : "bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
    dotClasses: isHigh ? "bg-rose-500" : "bg-rose-400",
  };
}
