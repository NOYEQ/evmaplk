import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, MapPin, Navigation, Zap } from "lucide-react";
import { ConnectorList } from "@/components/station/ConnectorList";
import { StatusBadge } from "@/components/station/StatusBadge";
import { getCanonicalSiteUrl } from "@/lib/base-path";
import { getGoogleMapsUrl } from "@/lib/geo";
import {
  getCitySummaries,
  getStationsByCitySlug,
} from "@/lib/supabase/queries";

export const revalidate = 300;

export async function generateStaticParams() {
  try {
    const cities = await getCitySummaries();
    return cities.map((c) => ({ city: c.citySlug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city } = await params;
  const stations = await getStationsByCitySlug(city);
  if (!stations.length) return { title: "City Not Found" };

  const cityName = stations[0].city;
  return {
    title: `EV Charging Stations in ${cityName}, Sri Lanka`,
    description: `Browse ${stations.length} verified EV charging stations in ${cityName}, Sri Lanka with CCS2, CHAdeMO, GB/T, and Type 2 availability plus live driver check-ins.`,
    alternates: {
      canonical: `${getCanonicalSiteUrl()}/city/${stations[0].city_slug}`,
    },
  };
}

export default async function CityPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city } = await params;
  const [stations, allCities] = await Promise.all([
    getStationsByCitySlug(city),
    getCitySummaries(),
  ]);

  if (!stations.length) notFound();

  const cityName = stations[0].city;
  const dcCount = stations.filter((s) =>
    s.connectors.some((c) => c.current_type === "DC"),
  ).length;
  const count24h = stations.filter((s) => s.is_24_hours).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Sri Lanka City Directory
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            EV Charging Stations in {cityName}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {stations.length} verified{" "}
            {stations.length === 1 ? "station" : "stations"} &middot; {dcCount}{" "}
            DC fast {dcCount === 1 ? "hub" : "hubs"} &middot; {count24h} open
            24/7
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Zap className="h-4 w-4" aria-hidden="true" />
          Open Interactive Map
        </Link>
      </div>

      {/* Station Cards */}
      <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {stations.map((station) => (
          <li
            key={station.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span>{station.network}</span>
                {station.is_24_hours && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    24/7
                  </span>
                )}
              </div>

              <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                <Link
                  href={`/stations/${station.slug}`}
                  className="hover:text-emerald-700 hover:underline dark:hover:text-emerald-400"
                >
                  {station.name}
                </Link>
              </h2>

              <div className="mt-2">
                <StatusBadge
                  status={station.current_status}
                  lastVerifiedAt={station.last_verified_at}
                  compact
                />
              </div>

              <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{station.address}</span>
              </p>

              <div className="mt-3">
                <ConnectorList connectors={station.connectors} compact />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
              <Link
                href={`/stations/${station.slug}`}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Status &amp; check-ins &rarr;
              </Link>
              <a
                href={getGoogleMapsUrl(station)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                Directions
              </a>
            </div>
          </li>
        ))}
      </ul>

      {/* Other Cities Directory */}
      <section className="mt-10 border-t border-slate-200 pt-6 dark:border-slate-800">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Other Sri Lanka Cities
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {allCities.map((c) => (
            <li key={c.citySlug}>
              <Link
                href={`/city/${c.citySlug}`}
                aria-current={c.citySlug === city ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  c.citySlug === city
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                }`}
              >
                {c.city}
                <span className="opacity-70">({c.count})</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
