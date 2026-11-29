import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/siteSettings";
import { SITE_URL } from "@/lib/seo";

// The other half of the CMS indexing switch: the meta tag tells a crawler not to
// index a page it has already fetched, this tells it not to fetch at all.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const { indexing, availability } = await getSiteSettings();

  // Not launched yet: keep crawlers out entirely. (Maintenance never gets here —
  // proxy.ts answers robots.txt with 503, which pauses crawling.)
  if (availability.mode === "coming-soon") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  // noindex: crawlers must still fetch pages to see the noindex (meta tag and
  // X-Robots-Tag from proxy.ts). A Disallow would hide it and leave pages that
  // are already indexed in the results. No sitemap either.
  if (indexing.noindex) {
    return { rules: { userAgent: "*", allow: "/" } };
  }

  return {
    // `?q=` search results are thin duplicates of the archive they filter.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/blog?q=", "/*?q="] },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL.replace(/^https?:\/\//, ""),
  };
}
