import { PlugZap, Zap } from "lucide-react";
import type { StationConnector } from "@/types/station";

interface ConnectorListProps {
  connectors: StationConnector[];
  compact?: boolean;
}

export function ConnectorList({
  connectors,
  compact = false,
}: ConnectorListProps) {
  if (!connectors.length) {
    return (
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Connector details pending verification.
      </p>
    );
  }

  if (compact) {
    return (
      <ul className="flex flex-wrap gap-1.5" aria-label="Available connectors">
        {connectors.map((c) => (
          <li
            key={c.id}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${
              c.current_type === "DC"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
            }`}
          >
            <span>{c.type}</span>
            <span className="opacity-75">{Number(c.power_kw)}kW</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" aria-label="Connector specifications">
      {connectors.map((c) => {
        const isDc = c.current_type === "DC";
        return (
          <li
            key={c.id}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/60"
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  isDc
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                    : "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300"
                }`}
              >
                {isDc ? (
                  <Zap className="h-4.5 w-4.5" aria-hidden="true" />
                ) : (
                  <PlugZap className="h-4.5 w-4.5" aria-hidden="true" />
                )}
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {c.type}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {c.current_type} &middot; {c.port_count}{" "}
                  {c.port_count === 1 ? "port" : "ports"}
                </p>
              </div>
            </div>
            <span className="rounded-md bg-white px-2 py-1 text-xs font-bold text-slate-800 shadow-xs ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700">
              {Number(c.power_kw)} kW
            </span>
          </li>
        );
      })}
    </ul>
  );
}
