"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  X,
} from "lucide-react";
import { CheckInForm } from "@/components/station/CheckInForm";
import { CheckInTimeline } from "@/components/station/CheckInTimeline";
import { ConnectorList } from "@/components/station/ConnectorList";
import { StatusBadge } from "@/components/station/StatusBadge";
import { withBasePath } from "@/lib/base-path";
import {
  formatDistanceKm,
  getGoogleMapsUrl,
  getWazeUrl,
} from "@/lib/geo";
import type { CheckIn, Station, StationStatus } from "@/types/station";

interface StationDrawerProps {
  station: Station | null;
  distanceKm?: number | null;
  onClose: () => void;
  onStationUpdated: (
    stationId: string,
    status: StationStatus,
    verifiedAt: string,
  ) => void;
}

export function StationDrawer({
  station,
  distanceKm,
  onClose,
  onStationUpdated,
}: StationDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [loadingCheckIns, setLoadingCheckIns] = useState(false);

  useEffect(() => {
    if (!station) return;

    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [station, onClose]);

  useEffect(() => {
    if (!station) return;
    let cancelled = false;
    setLoadingCheckIns(true);

    fetch(withBasePath(`/api/stations/${encodeURIComponent(station.slug)}/check-ins`))
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { checkIns?: CheckIn[] } | null) => {
        if (!cancelled && data?.checkIns) {
          setCheckIns(data.checkIns);
        }
      })
      .catch(() => {
        if (!cancelled) setCheckIns([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingCheckIns(false);
      });

    return () => {
      cancelled = true;
    };
  }, [station]);

  if (!station) return null;

  const mapsUrl = getGoogleMapsUrl(station);
  const wazeUrl = getWazeUrl(station.lat, station.lng);

  return (
    <div
      className="fixed inset-x-0 bottom-0 top-14 z-40 flex items-end justify-start sm:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-labelledby="station-drawer-title"
    >
      {/* Backdrop on mobile/tablet */}
      <div
        className="fixed inset-0 top-14 bg-slate-950/40 backdrop-blur-[1px] sm:bg-slate-950/20"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex max-h-[82svh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-slate-200 bg-white shadow-2xl sm:max-h-none sm:w-[420px] sm:rounded-none sm:border-r sm:border-t-0 dark:border-slate-800 dark:bg-slate-950">
        {/* Mobile drag handle indicator */}
        <div
          className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>{station.network}</span>
              <span aria-hidden="true">&middot;</span>
              <Link
                href={`/city/${station.city_slug}`}
                className="underline decoration-slate-300 underline-offset-2 hover:text-emerald-600 dark:decoration-slate-700"
              >
                {station.city}
              </Link>
              {distanceKm != null && (
                <>
                  <span aria-hidden="true">&middot;</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatDistanceKm(distanceKm)} away
                  </span>
                </>
              )}
            </div>
            <h2
              id="station-drawer-title"
              className="mt-0.5 text-lg font-bold leading-snug text-slate-900 dark:text-white"
            >
              {station.name}
            </h2>
            <div className="mt-2">
              <StatusBadge
                status={station.current_status}
                lastVerifiedAt={station.last_verified_at}
              />
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close station details"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
          {/* Navigation Handoff Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              Google Maps
            </a>
            <a
              href={wazeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Waze
            </a>
          </div>

          {/* Address & Key Info */}
          <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-sm dark:border-slate-800 dark:bg-slate-900/50">
            <p className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <span>{station.address}</span>
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {station.is_24_hours ? "Open 24/7" : "Standard / Business Hours"}
              </span>
              {station.metadata.pricingNote && (
                <span>&middot; {station.metadata.pricingNote}</span>
              )}
              {station.metadata.phone && (
                <a
                  href={`tel:${station.metadata.phone}`}
                  className="inline-flex items-center gap-1 font-medium text-emerald-700 underline dark:text-emerald-400"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {station.metadata.phone}
                </a>
              )}
            </div>
            {station.metadata.parkingNotes && (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  Tip:
                </strong>{" "}
                {station.metadata.parkingNotes}
              </p>
            )}
            {station.metadata.amenities &&
              station.metadata.amenities.length > 0 && (
                <ul
                  className="flex flex-wrap gap-1.5 pt-1"
                  aria-label="Amenities"
                >
                  {station.metadata.amenities.map((a) => (
                    <li
                      key={a}
                      className="rounded-md bg-white px-2 py-0.5 text-xs text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                    >
                      {a}
                    </li>
                  ))}
                </ul>
              )}
          </div>

          {/* Connectors */}
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Connectors
            </h3>
            <ConnectorList connectors={station.connectors} />
          </section>

          {/* Crowdsourced Check-in Form */}
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Live Reliability Check-In
            </h3>
            <CheckInForm
              stationId={station.id}
              stationName={station.name}
              onSuccess={({ checkIn, status, verifiedAt }) => {
                setCheckIns((prev) => [checkIn, ...prev]);
                onStationUpdated(station.id, status, verifiedAt);
              }}
            />
          </section>

          {/* Recent Check-Ins */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Recent Driver Reports
              </h3>
              <Link
                href={`/stations/${station.slug}`}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Full station page &rarr;
              </Link>
            </div>
            <CheckInTimeline checkIns={checkIns} loading={loadingCheckIns} />
          </section>

          <div className="border-t border-slate-100 pt-3 text-[11px] text-slate-400 dark:border-slate-800 dark:text-slate-500">
            {station.metadata.source && (
              <p>
                Location data via {station.metadata.source}
                {station.metadata.sourceRef
                  ? ` (${station.metadata.sourceRef})`
                  : ""}
                . Statuses crowdsourced by PowerEVLK drivers.
              </p>
            )}
            <p className={station.metadata.source ? "mt-1" : ""}>
              PowerEVLK &middot; Powered by Noyeq
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
