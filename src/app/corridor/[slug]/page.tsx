import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Compass, MapPin, Mountain, Navigation, Route } from "lucide-react";
import { ConnectorList } from "@/components/station/ConnectorList";
import { StatusBadge } from "@/components/station/StatusBadge";
import { getCanonicalSiteUrl } from "@/lib/base-path";
import { CORRIDORS, getCorridorBySlug } from "@/lib/data/corridors";
import { getGoogleMapsUrl } from "@/lib/geo";
import { getStationsByCorridorSlug } from "@/lib/supabase/queries";

export const revalidate = 300;

export function generateStaticParams() {
  return CORRIDORS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const corridor = getCorridorBySlug(slug);
  if (!corridor) return { title: "Corridor Not Found" };

  return {
    title: corridor.title,
    description: corridor.description,
    alternates: {
      canonical: `${getCanonicalSiteUrl()}/corridor/${corridor.slug}`,
    },
  };
}

export default async function CorridorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const corridor = getCorridorBySlug(slug);
  if (!corridor) notFound();

  let stations: Awaited<ReturnType<typeof getStationsByCorridorSlug>> = [];
  try {
    stations = await getStationsByCorridorSlug(slug);
  } catch (error) {
    console.error(`[CorridorPage:${slug}] Failed to load stations:`, error);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Corridor Switcher */}
      <nav aria-label="Highway corridors" className="mb-6">
        <ul className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {CORRIDORS.map((item) => {
            const active = item.slug === corridor.slug;
            return (
              <li key={item.slug} className="shrink-0">
                <Link
                  href={`/corridor/${item.slug}`}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  }`}
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.shortTitle}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Hero Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900/70">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          Route Charging Guide &middot; ~{corridor.distanceKm} km
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          {corridor.title}
        </h1>
        <p className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
          <Route className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          {corridor.routeSummary}
        </p>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {corridor.description}
        </p>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-amber-50 p-3.5 text-xs text-amber-950 dark:bg-amber-950/40 dark:text-amber-200">
          <Mountain className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong className="font-semibold">Range &amp; Elevation Note:</strong>{" "}
            {corridor.elevationNote}
          </p>
        </div>
      </div>

      {/* Stations along this corridor */}
      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Charging Stops ({stations.length})
          </h2>
          <Link
            href="/submit"
            className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Missing a charger on this route? Submit it &rarr;
          </Link>
        </div>

        {stations.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-800">
            No verified stations listed on this corridor yet.
          </p>
        ) : (
          <ol className="space-y-3">
            {stations.map((station) => (
              <li
                key={station.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900/70"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <span>{station.network}</span>
                      <span aria-hidden="true">&middot;</span>
                      <Link
                        href={`/city/${station.city_slug}`}
                        className="text-emerald-700 hover:underline dark:text-emerald-400"
                      >
                        {station.city}
                      </Link>
                      {station.is_24_hours && (
                        <>
                          <span aria-hidden="true">&middot;</span>
                          <span>24/7</span>
                        </>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      <Link
                        href={`/stations/${station.slug}`}
                        className="hover:text-emerald-700 hover:underline dark:hover:text-emerald-400"
                      >
                        {station.name}
                      </Link>
                    </h3>

                    <StatusBadge
                      status={station.current_status}
                      lastVerifiedAt={station.last_verified_at}
                    />

                    <p className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                      <MapPin
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      {station.address}
                    </p>

                    <div className="pt-1">
                      <ConnectorList connectors={station.connectors} compact />
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2 sm:flex-col">
                    <a
                      href={getGoogleMapsUrl(station)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950"
                    >
                      <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                      Navigate
                    </a>
                    <Link
                      href={`/stations/${station.slug}`}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-xl border border-slate-300 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Check-Ins
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
