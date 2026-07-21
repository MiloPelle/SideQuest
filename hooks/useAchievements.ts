"use client";

import { useCallback, useEffect, useState } from "react";
import { computeEarnedAchievements } from "@/lib/achievements";
import { Achievement, Completion } from "@/lib/types";
import {
  loadSeenAchievements,
  saveSeenAchievements,
  SEEN_ACHIEVEMENTS_KEY,
  SEEN_ACHIEVEMENTS_CHANGED_EVENT,
} from "@/lib/storage";

export function useAchievements(completions: Completion[], totalPoints: number) {
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // localStorage is unavailable during SSR, so the real value can only be read client-side.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSeenIds(loadSeenAchievements());
    setLoaded(true);

    function refresh() {
      setSeenIds(loadSeenAchievements());
    }
    function onStorage(e: StorageEvent) {
      if (e.key === SEEN_ACHIEVEMENTS_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(SEEN_ACHIEVEMENTS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(SEEN_ACHIEVEMENTS_CHANGED_EVENT, refresh);
    };
  }, []);

  const earned: Achievement[] = computeEarnedAchievements(completions, totalPoints);
  const newlyEarned: Achievement[] = loaded ? earned.filter((a) => !seenIds.includes(a.id)) : [];

  const markSeen = useCallback(
    (ids: string[]) => {
      const next = Array.from(new Set([...seenIds, ...ids]));
      saveSeenAchievements(next);
      setSeenIds(next);
    },
    [seenIds]
  );

  return { earned, newlyEarned, markSeen, loaded };
}
