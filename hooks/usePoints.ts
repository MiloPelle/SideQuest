"use client";

import { useCallback, useEffect, useState } from "react";
import { Completion, Quest, QuestTier } from "@/lib/types";
import { awardedPointsFor } from "@/lib/quests";
import {
  loadCompletions,
  saveCompletions,
  COMPLETIONS_KEY,
  COMPLETIONS_CHANGED_EVENT,
} from "@/lib/storage";

export function usePoints() {
  const [completions, setCompletions] = useState<Completion[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // localStorage is unavailable during SSR, so the real value can only be read client-side.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCompletions(loadCompletions());
    setLoaded(true);

    function refresh() {
      setCompletions(loadCompletions());
    }
    function onStorage(e: StorageEvent) {
      if (e.key === COMPLETIONS_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(COMPLETIONS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(COMPLETIONS_CHANGED_EVENT, refresh);
    };
  }, []);

  const addCompletion = useCallback(
    (quest: Quest, tier: QuestTier = "regular", periodKey: string | null = null) => {
      const next: Completion[] = [
        ...completions,
        {
          id: crypto.randomUUID(),
          questId: quest.id,
          playerId: "you",
          completedAt: new Date().toISOString(),
          pointsAwarded: awardedPointsFor(quest, tier),
          tier,
          periodKey,
        },
      ];
      saveCompletions(next);
      setCompletions(next);
    },
    [completions]
  );

  const totalPoints = completions.reduce((sum, c) => sum + c.pointsAwarded, 0);

  return { totalPoints, completions, addCompletion, loaded };
}
