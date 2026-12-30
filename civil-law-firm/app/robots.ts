import type { MetadataRoute } from "next";
import { FIRM_CONFIG } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/about", "/advocates", "/contact", "/practice-areas/", "/privacy", "/terms"],
      disallow: ["/admin", "/admin/", "/assessment", "/assessment/", "/api", "/api/"],
    },
    sitemap: `${FIRM_CONFIG.siteUrl}/sitemap.xml`,
  };
}
