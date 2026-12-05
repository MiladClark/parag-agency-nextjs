import { getSiteSettings } from "@/lib/siteSettings";
import { SITE_URL } from "@/lib/seo";

// robots.txt. The panel owns it (website → «نقشه سایت و robots»): whatever is
// written there is served as-is; an empty box serves this site's default below.
// «به‌زودی» always closes the site to crawlers; «در حال نگهداری» never gets here
// (proxy.ts answers 503, which pauses crawling). The noindex switch does not
// touch this file — crawlers must keep fetching pages to see their noindex.
export const revalidate = 3600;

const DEFAULT_RULES = [
  "User-agent: *",
  "Allow: /",
  "Disallow: /api/",
  // `?q=` search results are thin duplicates of the archive they filter.
  "Disallow: /*?q=",
];

const defaultRobots = () => [...DEFAULT_RULES, "", `Sitemap: ${SITE_URL}/sitemap.xml`].join("\n");

const CLOSED = "User-agent: *\nDisallow: /";

export async function GET() {
  const { availability, robots } = await getSiteSettings();
  const text = availability.mode === "coming-soon" ? CLOSED : (robots.txt ?? defaultRobots());
  return new Response(`${text.replace(/\r\n?/g, "\n").trim()}\n`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      // Short CDN lifetime, no stale copies. The panel's cache hook only clears
      // Next's cache, not the CDN's edges, and each edge keeps its own copy: with
      // a long s-maxage + stale-while-revalidate, a brief «به‌زودی» left some
      // edges serving "Disallow: /" for up to a day after the site went live.
      // Crawlers fetch robots.txt rarely, so going to the origin costs nothing.
      "Cache-Control": "public, max-age=0, s-maxage=60, must-revalidate",
    },
  });
}
