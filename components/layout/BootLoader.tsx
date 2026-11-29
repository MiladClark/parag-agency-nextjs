import type { ReactNode } from "react";

/**
 * Minimal first-load screen: the site's mark settles in (soft fade/blur), a
 * hairline sweeps under it, and the whole screen fades away once the page has
 * loaded. Server-rendered and CSS-driven, so it is on screen from the first
 * paint, before any JavaScript bundle runs.
 *
 * Shown on every full page load (first visit and every refresh). Moves between
 * pages are client navigations: they use the page flip, not this screen.
 *
 * Wiring (both pieces are needed):
 *   1. <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} /> in <head>,
 *      AFTER the theme-init script, so the screen already has the right theme.
 *   2. <BootLoader>{inline logo svg}</BootLoader> as the first child of <body>.
 * The logo must be inline SVG (not <img>), so it never waits on a request.
 *
 * The script only ever adds html[data-boot="done"]; the element itself stays
 * in the DOM (removing it before hydration would break React's hydration).
 */

/** Minimum time on screen (ms) so the entrance can finish; max wait for `load`. */
const MIN_MS = 900;
const MAX_MS = 3000;

export const BOOT_SCRIPT = `(function(){var d=document.documentElement;var t0=Date.now(),min=matchMedia("(prefers-reduced-motion: reduce)").matches?250:${MIN_MS},f=false;function go(){if(f)return;f=true;setTimeout(function(){d.setAttribute("data-boot","done")},Math.max(0,min-(Date.now()-t0)))}if(document.readyState==="complete")go();else addEventListener("load",go,{once:true});setTimeout(go,${MAX_MS})})();`;

export function BootLoader({ children }: { children: ReactNode }) {
  return (
    <div id="boot-loader" aria-hidden="true">
      <div className="boot-mark">{children}</div>
      <div className="boot-line">
        <span />
      </div>
      <noscript
        dangerouslySetInnerHTML={{ __html: "<style>#boot-loader{display:none}</style>" }}
      />
    </div>
  );
}
