import type { MetadataRoute } from "next";
import { FIRM_CONFIG, PRACTICE_AREAS_META } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = FIRM_CONFIG.siteUrl;
  const staticRoutes = ["", "/about", "/advocates", "/contact", "/privacy", "/terms", "/schedule"];
  const practiceRoutes = PRACTICE_AREAS_META.map((a) => `/practice-areas/${a.slug}`);

  return [...staticRoutes, ...practiceRoutes].map((route) => ({
    url: `${base}${route}`,
    changeFrequency: "monthly",
    priority: route === "" ? 1 : 0.7,
  }));
}
