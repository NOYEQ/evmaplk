import { formatRelativeTime } from "@/lib/status";
import type { CheckIn, StationStatus } from "@/types/station";

const STATUS_DOT: Record<StationStatus, { label: string; dot: string }> = {
  working: { label: "Working", dot: "bg-emerald-500" },
  queue: { label: "Queue", dot: "bg-amber-500" },
  offline: { label: "Offline", dot: "bg-rose-500" },
  blocked: { label: "Blocked", dot: "bg-rose-600" },
  unknown: { label: "Unknown", dot: "bg-slate-400" },
};

interface CheckInTimelineProps {
  checkIns: CheckIn[];
  loading?: boolean;
}

export function CheckInTimeline({
  checkIns,
  loading = false,
}: CheckInTimelineProps) {
  if (loading) {
    return (
      <div className="space-y-2" aria-busy="true">
        <div className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70" />
      </div>
    );
  }

  if (!checkIns.length) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        No driver check-ins in the last 30 days. Be the first to share a live
        update!
      </p>
    );
  }

  return (
    <ol className="space-y-2.5" aria-label="Recent driver check-ins">
      {checkIns.map((ci) => {
        const meta = STATUS_DOT[ci.status] ?? STATUS_DOT.unknown;
        return (
          <li
            key={ci.id}
            className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/60"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                <span
                  className={`h-2 w-2 rounded-full ${meta.dot}`}
                  aria-hidden="true"
                />
                {meta.label}
              </span>
              <time
                dateTime={ci.created_at}
                className="text-xs text-slate-500 dark:text-slate-400"
              >
                {formatRelativeTime(ci.created_at)}
              </time>
            </div>
            {ci.note ? (
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {ci.note}
              </p>
            ) : (
              <p className="mt-1 text-xs italic text-slate-400 dark:text-slate-500">
                Status confirmed without note
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
