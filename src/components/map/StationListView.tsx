"use client";

import Link from "next/link";
import { Clock, MapPin, Navigation } from "lucide-react";
import { ConnectorList } from "@/components/station/ConnectorList";
import { StatusBadge } from "@/components/station/StatusBadge";
import { formatDistanceKm, getGoogleMapsUrl } from "@/lib/geo";
import type { Station } from "@/types/station";

interface StationListViewProps {
  stations: Array<{ station: Station; distanceKm: number | null }>;
  onSelectStation: (station: Station) => void;
}

export function StationListView({
  stations,
  onSelectStation,
}: StationListViewProps) {
  if (!stations.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-base font-semibold text-slate-900 dark:text-white">
          No charging stations match your current filters.
        </p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Try clearing a connector chip or searching another city.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-3 py-4 sm:px-5">
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {stations.map(({ station, distanceKm }) => (
          <li
            key={station.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900/70"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {station.network} &middot; {station.city}
                  </p>
                  <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                    <button
                      type="button"
                      onClick={() => onSelectStation(station)}
                      className="text-left hover:text-emerald-700 hover:underline dark:hover:text-emerald-400"
                    >
                      {station.name}
                    </button>
                  </h2>
                </div>
                {distanceKm != null && (
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {formatDistanceKm(distanceKm)}
                  </span>
                )}
              </div>

              <div className="mt-2">
                <StatusBadge
                  status={station.current_status}
                  lastVerifiedAt={station.last_verified_at}
                  compact
                />
              </div>

              <p className="mt-2.5 flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{station.address}</span>
              </p>

              <div className="mt-3">
                <ConnectorList connectors={station.connectors} compact />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                {station.is_24_hours && (
                  <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    24/7
                  </span>
                )}
                <Link
                  href={`/stations/${station.slug}`}
                  className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Details &rarr;
                </Link>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={getGoogleMapsUrl(station)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  Navigate
                </a>
                <button
                  type="button"
                  onClick={() => onSelectStation(station)}
                  className="inline-flex min-h-[36px] items-center rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Check In
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
