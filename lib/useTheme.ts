"use client";

import { useSyncExternalStore } from "react";
import { applyTheme, setStoredTheme, DEFAULT_THEME, type ThemeId } from "./theme";
import { switchThemeWithTransition } from "./themeTransition";

const listeners = new Set<() => void>();
let observer: MutationObserver | undefined;

function snapshot(): ThemeId {
  return document.documentElement.dataset.theme === "light" ? "light" : DEFAULT_THEME;
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  if (!observer) {
    observer = new MutationObserver(() => listeners.forEach(listener => listener()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) {
      observer?.disconnect();
      observer = undefined;
    }
  };
}

const serverSnapshot = () => DEFAULT_THEME;

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  // `origin` is the clicked toggle: the new theme spreads out from its centre.
  // The switch itself is synchronous (storage + data-theme on <html>), so the
  // view transition's new snapshot already carries the new theme.
  const toggle = (origin?: HTMLElement | null) => {
    const next = snapshot() === "dark" ? "light" : "dark";
    switchThemeWithTransition(origin ?? null, () => {
      setStoredTheme(next);
      applyTheme(next);
    });
  };
  return { theme, toggle };
}
