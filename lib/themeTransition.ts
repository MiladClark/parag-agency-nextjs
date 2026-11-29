/**
 * Theme switch with the jewlery project's "circle-spread" view transition: the
 * new theme is revealed by a circle growing from the centre of the toggle
 * button (480 ms, ease-in-out). CSS lives in the view-transition block of
 * globals.css (`html[data-vt="js-controlled"]`).
 *
 * `apply` must switch the theme synchronously (set the attribute/class, write
 * storage, set React state); it runs inside flushSync so the new snapshot is
 * the finished new theme. With reduced motion, without the API or without an
 * origin element, the theme simply switches.
 */

import { flushSync } from "react-dom";

export function switchThemeWithTransition(
  origin: HTMLElement | null,
  apply: () => void,
  duration = 480,
) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!origin || reduce || typeof document.startViewTransition !== "function") {
    apply();
    return;
  }

  const root = document.documentElement;
  root.dataset.vt = "js-controlled";

  const transition = document.startViewTransition(() => {
    flushSync(apply);
  });

  // Only the latest transition clears the flag: if another one started before
  // this one ended (fast clicks), clearing it would drop that one to the
  // browser default cross-fade.
  const holder = root as HTMLElement & { __vt?: ViewTransition };
  holder.__vt = transition;
  transition.finished.finally(() => {
    if (holder.__vt !== transition) return;
    holder.__vt = undefined;
    if (root.dataset.vt === "js-controlled") delete root.dataset.vt;
  });

  transition.ready
    .then(() => {
      const { top, left, width, height } = origin.getBoundingClientRect();
      const x = left + width / 2;
      const y = top + height / 2;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );
      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(() => {
      /* transition skipped (e.g. tab hidden): the theme is already applied */
    });
}
