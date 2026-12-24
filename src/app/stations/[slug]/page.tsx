import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Compass,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
} from "lucide-react";
import { ConnectorList } from "@/components/station/ConnectorList";
import { StationLiveSection } from "@/components/station/StationLiveSection";
import { StatusBadge } from "@/components/station/StatusBadge";
import { getCanonicalSiteUrl } from "@/lib/base-path";
import { getCorridorBySlug } from "@/lib/data/corridors";
import {
  formatDistanceKm,
  getGoogleMapsUrl,
  getWazeUrl,
  haversineDistanceKm,
} from "@/lib/geo";
import {
  getAllVerifiedStations,
  getRecentCheckIns,
  getStationBySlug,
} from "@/lib/supabase/queries";

export const revalidate = 300;

export async function generateStaticParams() {
  try {
    const stations = await getAllVerifiedStations();
    return stations.map((s) => ({ slug: s.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const station = await getStationBySlug(slug);
  if (!station) {
    return { title: "Station Not Found" };
  }

  const connectorSummary = station.connectors
    .map((c) => `${c.type} (${c.power_kw}kW)`)
    .join(", ");

  return {
    title: `${station.name} — ${station.city} EV Charger`,
    description: `${station.network} EV charging station in ${station.city}, Sri Lanka. Connectors: ${connectorSummary || "See details"}. Live crowdsourced reliability check-ins on PowerEVLK.`,
    alternates: {
      canonical: `${getCanonicalSiteUrl()}/stations/${station.slug}`,
    },
  };
}

export default async function StationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const station = await getStationBySlug(slug);
  if (!station) notFound();

  const [checkIns, allStations] = await Promise.all([
    getRecentCheckIns(station.id, 20),
    getAllVerifiedStations(),
  ]);

  const nearbyStations = allStations
    .filter((s) => s.id !== station.id)
    .map((s) => ({
      station: s,
      distanceKm: haversineDistanceKm(station.lat, station.lng, s.lat, s.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 4);

  const mapsUrl = getGoogleMapsUrl(station);
  const wazeUrl = getWazeUrl(station.lat, station.lng);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Place",
    name: station.name,
    address: {
      "@type": "PostalAddress",
      streetAddress: station.address,
      addressLocality: station.city,
      addressCountry: "LK",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: station.lat,
      longitude: station.lng,
    },
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="mb-5 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1 hover:text-emerald-600 dark:hover:text-emerald-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All Sri Lanka Chargers
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/city/${station.city_slug}`}
          className="hover:text-emerald-600 dark:hover:text-emerald-400"
        >
          {station.city}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-slate-800 dark:text-slate-200">
          {station.name}
        </span>
      </nav>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Specs & Info */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <span>{station.network}</span>
              <span aria-hidden="true">&middot;</span>
              <Link
                href={`/city/${station.city_slug}`}
                className="hover:underline"
              >
                {station.city}
              </Link>
            </div>

            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {station.name}
            </h1>

            <p className="mt-3 flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <span>{station.address}</span>
            </p>

            <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {station.is_24_hours ? "Open 24/7" : "Standard / Business Hours"}
              </span>
              {station.metadata.operatorApp && (
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  App: {station.metadata.operatorApp}
                </span>
              )}
              {station.metadata.pricingNote && (
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {station.metadata.pricingNote}
                </span>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                Open in Google Maps
              </a>
              <a
                href={wazeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Navigate with Waze
              </a>
            </div>
          </div>

          {/* Connectors */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900/70">
            <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
              Available Connectors
            </h2>
            <ConnectorList connectors={station.connectors} />
          </section>

          {/* Amenities & Host Notes */}
          {(station.metadata.parkingNotes ||
            station.metadata.phone ||
            (station.metadata.amenities &&
              station.metadata.amenities.length > 0)) && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900/70">
              <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
                Driver Notes &amp; Amenities
              </h2>
              {station.metadata.parkingNotes && (
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  {station.metadata.parkingNotes}
                </p>
              )}
              {station.metadata.phone && (
                <p className="mt-3 text-sm">
                  <a
                    href={`tel:${station.metadata.phone}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {station.metadata.phone}
                  </a>
                </p>
              )}
              {station.metadata.amenities &&
                station.metadata.amenities.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {station.metadata.amenities.map((amenity) => (
                      <li
                        key={amenity}
                        className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {amenity}
                      </li>
                    ))}
                  </ul>
                )}
            </section>
          )}

          {station.metadata.source && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Base location data attributed to{" "}
              <span className="font-medium">{station.metadata.source}</span>
              {station.metadata.sourceRef
                ? ` (${station.metadata.sourceRef})`
                : ""}
              .
            </p>
          )}

          {/* Corridors */}
          {station.corridors.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Highway Corridors Served
              </h2>
              <ul className="flex flex-wrap gap-2">
                {station.corridors.map((cSlug) => {
                  const corridor = getCorridorBySlug(cSlug);
                  return (
                    <li key={cSlug}>
                      <Link
                        href={`/corridor/${cSlug}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-400 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                        {corridor ? corridor.shortTitle : cSlug}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        {/* Right Column: Live Status & Check-in */}
        <div className="lg:col-span-5">
          <StationLiveSection
            stationId={station.id}
            stationName={station.name}
            initialStatus={station.current_status}
            initialVerifiedAt={station.last_verified_at}
            initialCheckIns={checkIns}
          />
        </div>
      </div>

      {/* Nearby Backup Stations */}
      {nearbyStations.length > 0 && (
        <section className="mt-10 border-t border-slate-200 pt-8 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Nearby Backup Charging Stations
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {nearbyStations.map(({ station: nearby, distanceKm }) => (
              <li
                key={nearby.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {nearby.network} &middot; {nearby.city}
                    </p>
                    <Link
                      href={`/stations/${nearby.slug}`}
                      className="mt-0.5 block text-sm font-bold text-slate-900 hover:text-emerald-700 hover:underline dark:text-white dark:hover:text-emerald-400"
                    >
                      {nearby.name}
                    </Link>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {formatDistanceKm(distanceKm)}
                  </span>
                </div>
                <div className="mt-2">
                  <StatusBadge
                    status={nearby.current_status}
                    lastVerifiedAt={nearby.last_verified_at}
                    compact
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
