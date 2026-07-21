"use client";

import { useCallback, useEffect, useState } from "react";
import {
  loadTheme,
  saveTheme,
  Theme,
  THEME_KEY,
  THEME_CHANGED_EVENT,
} from "@/lib/storage";

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // localStorage and <html> are unavailable/unreliable during SSR;
    // the real preference can only be read and applied client-side.
    const initial = loadTheme();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
    setLoaded(true);

    function refresh() {
      const current = loadTheme();
      setTheme(current);
      document.documentElement.setAttribute("data-theme", current);
    }
    function onStorage(e: StorageEvent) {
      if (e.key === THEME_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(THEME_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(THEME_CHANGED_EVENT, refresh);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    saveTheme(next);
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
  }, [theme]);

  return { theme, toggleTheme, loaded };
}
