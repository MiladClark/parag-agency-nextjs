"use client";

/**
 * Turns every move between the site's pages into the language switch's page flip
 * (lib/page-flip.ts). It catches ordinary clicks on links to another page of the site
 * before Next's <Link> does, and makes the same navigation inside the flip. Left alone:
 * links that open elsewhere (new tab, modified click, download, mail, phone, another site)
 * and links with a #fragment (in-page anchors glide with the smooth scroller).
 */

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { flipTo, routeChanged } from "@/lib/pageFlip";

export function PageFlip() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    routeChanged(pathname);
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const raw = link.getAttribute("href") ?? "";
      if (raw.includes("#") || /^(mailto|tel|https?):/i.test(raw) && !raw.startsWith(window.location.origin)) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      e.preventDefault();
      const href = url.pathname + url.search;
      flipTo(href, () => router.push(href));
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return null;
}
