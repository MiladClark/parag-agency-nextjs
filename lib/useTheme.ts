"use client";

import { useSyncExternalStore } from "react";
import { applyTheme, setStoredTheme, DEFAULT_THEME, type ThemeId } from "./theme";
import { switchThemeWithTransition } from "./themeTransition";

function snapshot(): ThemeId {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}
function subscribe(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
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
