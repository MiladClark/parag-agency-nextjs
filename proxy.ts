import { NextResponse, type NextRequest } from "next/server";
import { CURRENT_TENANT } from "@/content/tenant";

// Site-wide switches from the Payload panel (website → «وضعیت نمایش سایت», and
// the indexing switch under «سئو و تحلیل»), enforced before any page or route:
//  - maintenance: every page answers 503 + Retry-After and the root layout shows
//    the status screen. Search engines read 503 as a short outage and keep the
//    site's rankings; a 200 page with noindex would start dropping it.
//    APIs, feeds and sitemaps answer 503 as well — the whole site is closed.
//  - coming-soon: the status screen with 200 and noindex (nothing to rank yet).
//  - noindex: X-Robots-Tag on every response — pages, feeds and API alike.
// The CMS cache hook (/api/cache), Next's own files and static assets stay open.
const PAYLOAD_URL = process.env.PAYLOAD_URL || "http://localhost:3601";
const TTL_MS = 10_000;
const RETRY_AFTER_SECONDS = "1800";
const NOINDEX = "noindex, nofollow";

type Mode = "live" | "maintenance" | "coming-soon";
type Gate = { mode: Mode; noindex: boolean };

// Best effort: the proxy may run without shared module state, in which case
// every request just asks the CMS again (a small local call).
let memo: { gate: Gate; at: number } | null = null;

async function readGate(): Promise<Gate> {
  if (memo && Date.now() - memo.at < TTL_MS) return memo.gate;
  try {
    const res = await fetch(
      `${PAYLOAD_URL}/api/site/settings?tenant=${encodeURIComponent(CURRENT_TENANT)}`,
      { cache: "no-store", signal: AbortSignal.timeout(2500) },
    );
    if (!res.ok) throw new Error(`settings ${res.status}`);
    const data = (await res.json()) as {
      availability?: { mode?: string };
      indexing?: { noindex?: boolean };
    };
    const raw = data.availability?.mode;
    const gate: Gate = {
      mode: raw === "maintenance" || raw === "coming-soon" ? raw : "live",
      noindex: data.indexing?.noindex === true,
    };
    memo = { gate, at: Date.now() };
    return gate;
  } catch {
    // CMS unreachable: keep the last known state — never close a site over a hiccup.
    return memo?.gate ?? { mode: "live", noindex: false };
  }
}

/** Route handlers and files rather than pages: answered without the status screen. */
const isEndpoint = (path: string) =>
  path.startsWith("/api/") || /\.(?:xml|txt|json|webmanifest)$/.test(path);

/** Canonical host for www → apex redirect; prevents open redirect via spoofed X-Forwarded-Host. */
const CANONICAL_HOST = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://parag.agency").hostname
      .toLowerCase()
      .replace(/^www\./, "");
  } catch {
    return "parag.agency";
  }
})();

/** The host the visitor typed (behind a CDN, X-Forwarded-Host carries it). */
const requestHost = (request: NextRequest) =>
  (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "")
    .split(",")[0]
    .trim()
    .toLowerCase();

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // One host per site: www.example.com answers with a 301 to example.com, so
  // search engines index one copy of each page — the one the sitemap lists.
  const host = requestHost(request);
  if (host === `www.${CANONICAL_HOST}`) {
    return NextResponse.redirect(`https://${CANONICAL_HOST}${path}${request.nextUrl.search}`, 301);
  }

  const { mode, noindex } = await readGate();

  if (mode === "live") {
    const res = NextResponse.next();
    if (noindex) res.headers.set("X-Robots-Tag", NOINDEX);
    return res;
  }

  if (mode === "maintenance") {
    const headers = { "Retry-After": RETRY_AFTER_SECONDS, "Cache-Control": "no-store" };
    if (isEndpoint(path)) return new NextResponse(null, { status: 503, headers });
    // Same URL — the root layout renders the status screen in place of the page.
    return NextResponse.rewrite(request.nextUrl, { status: 503, headers });
  }

  // coming-soon: robots.ts keeps crawlers out; everything else is unpublished.
  if (path === "/robots.txt") return NextResponse.next();
  if (isEndpoint(path)) {
    return new NextResponse(null, { status: 404, headers: { "X-Robots-Tag": NOINDEX } });
  }
  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", NOINDEX);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export const config = {
  // Everything except Next's own files, the CMS cache hook and static assets
  // (the status screen needs its logo, fonts and styles).
  matcher: [
    "/((?!_next/|api/cache|.*\\.(?:png|jpe?g|gif|svg|webp|avif|ico|bmp|woff2?|ttf|otf|eot|css|js|map|mp4|webm|mp3|wav|pdf)$).*)",
  ],
};
