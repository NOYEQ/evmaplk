import { getStatusDisplay } from "@/lib/status";
import type { StationStatus } from "@/types/station";

interface StatusBadgeProps {
  status: StationStatus;
  lastVerifiedAt: string | null;
  showVerifiedTime?: boolean;
  compact?: boolean;
}

export function StatusBadge({
  status,
  lastVerifiedAt,
  showVerifiedTime = true,
  compact = false,
}: StatusBadgeProps) {
  const display = getStatusDisplay(status, lastVerifiedAt);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${
          compact ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs"
        } ${display.badgeClasses}`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            display.confidence === "high"
              ? "bg-current opacity-90"
              : display.dotClasses
          }`}
          aria-hidden="true"
        />
        {compact ? display.shortLabel : display.label}
      </span>
      {showVerifiedTime && (
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {display.verifiedText}
        </span>
      )}
    </div>
  );
}
