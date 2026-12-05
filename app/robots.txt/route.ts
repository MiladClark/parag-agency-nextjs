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
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
