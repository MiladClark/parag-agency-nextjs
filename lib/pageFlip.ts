/**
 * Every move between pages turns the page over, exactly like the language switch: the
 * View Transitions API with the `flip-x-in` animation in globals.css (`data-vt` on <html>).
 *
 * `flipTo` starts the turn and runs the navigation inside it; the turn holds the old page
 * until the router reports the new path (`routeChanged`, called by <PageFlip>), then
 * flips to it. It never waits longer than 2.5 s. With reduced motion, without the API,
 * or for the same path, it simply navigates.
 */

let pending: { path: string; done: () => void } | null = null;

export function flipTo(href: string, navigate: () => void) {
  const url = new URL(href, window.location.href);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || typeof document.startViewTransition !== "function" || url.pathname === window.location.pathname) {
    navigate();
    return;
  }

  const root = document.documentElement;
  root.dataset.vt = "flip-x-in";
  const transition = document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        let timer = 0;
        const done = () => {
          window.clearTimeout(timer);
          if (pending?.done === done) pending = null;
          resolve();
        };
        timer = window.setTimeout(done, 2500);
        pending = { path: url.pathname, done };
        navigate();
      }),
  );
  // Only the latest transition clears the flag: if another one started before
  // this one ended (fast clicks), clearing it would drop that one to the
  // browser default cross-fade.
  const holder = root as HTMLElement & { __vt?: ViewTransition };
  holder.__vt = transition;
  transition.finished.finally(() => {
    if (holder.__vt !== transition) return;
    holder.__vt = undefined;
    if (root.dataset.vt === "flip-x-in") delete root.dataset.vt;
  });
}

/** The router has arrived at `pathname`: a turn waiting for it may complete. */
export function routeChanged(pathname: string) {
  const waiting = pending;
  // a moment for the new page to paint its first frame (timers, not frames: rendering is
  // held while the page turns)
  if (waiting && pathname === waiting.path) window.setTimeout(waiting.done, 40);
}
