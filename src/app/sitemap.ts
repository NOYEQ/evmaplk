import type { MetadataRoute } from "next";
import { CORRIDORS } from "@/lib/data/corridors";
import {
  getAllVerifiedStations,
  getCitySummaries,
} from "@/lib/supabase/queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ).replace(/\/$/, "");

  let stations: Awaited<ReturnType<typeof getAllVerifiedStations>> = [];
  let cities: Awaited<ReturnType<typeof getCitySummaries>> = [];
  try {
    [stations, cities] = await Promise.all([
      getAllVerifiedStations(),
      getCitySummaries(),
    ]);
  } catch {
    // Allow build to succeed even if DB env vars are not yet configured
  }

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${baseUrl}/submit`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  const cityRoutes: MetadataRoute.Sitemap = cities.map((c) => ({
    url: `${baseUrl}/city/${c.citySlug}`,
    changeFrequency: "daily",
    priority: 0.85,
  }));

  const corridorRoutes: MetadataRoute.Sitemap = CORRIDORS.map((c) => ({
    url: `${baseUrl}/corridor/${c.slug}`,
    changeFrequency: "daily",
    priority: 0.85,
  }));

  const stationRoutes: MetadataRoute.Sitemap = stations.map((s) => ({
    url: `${baseUrl}/stations/${s.slug}`,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  return [...staticRoutes, ...cityRoutes, ...corridorRoutes, ...stationRoutes];
}
