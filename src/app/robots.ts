import type { MetadataRoute } from "next";
import { BASE_PATH, getCanonicalSiteUrl } from "@/lib/base-path";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getCanonicalSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: `${BASE_PATH}/`,
      disallow: [`${BASE_PATH}/admin`, `${BASE_PATH}/api/`],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
