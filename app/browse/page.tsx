"use client";

import { useMemo, useState } from "react";
import QuestCard from "@/components/QuestCard";
import {
  awardedPointsFor,
  getDailyExclusiveQuests,
  getDateKey,
  getRegularPool,
  getWeekKey,
  getWeeklyExclusiveQuest,
} from "@/lib/quests";
import { isCompletedInPeriod } from "@/lib/completions";
import { usePoints } from "@/hooks/usePoints";
import { Quest, QuestCategory, QuestTier } from "@/lib/types";

const CATEGORIES: QuestCategory[] = [
  "travel",
  "social",
  "creative",
  "adventure",
  "wellness",
  "learning",
];

interface LiveQuest {
  quest: Quest;
  tier: QuestTier;
  periodKey: string | null;
}

export default function BrowsePage() {
  const { completions, addCompletion, loaded } = usePoints();
  const [category, setCategory] = useState<QuestCategory | "all">("all");
  const [sort, setSort] = useState<"points-desc" | "points-asc">("points-desc");

  const liveQuests = useMemo<LiveQuest[]>(() => {
    const now = new Date();
    const dateKey = getDateKey(now);
    const weekKey = getWeekKey(now);
    const daily = getDailyExclusiveQuests(now).map((quest) => ({
      quest,
      tier: "daily" as const,
      periodKey: dateKey,
    }));
    const weekly = {
      quest: getWeeklyExclusiveQuest(now),
      tier: "weekly" as const,
      periodKey: weekKey,
    };
    const regular = getRegularPool(now).map((quest) => ({
      quest,
      tier: "regular" as const,
      periodKey: null,
    }));
    return [...daily, weekly, ...regular];
  }, []);

  const visible = liveQuests
    .filter((lq) => category === "all" || lq.quest.category === category)
    .sort((a, b) => {
      const diff = awardedPointsFor(a.quest, a.tier) - awardedPointsFor(b.quest, b.tier);
      return sort === "points-desc" ? -diff : diff;
    });

  function handleComplete(lq: LiveQuest) {
    addCompletion(lq.quest, lq.tier, lq.periodKey);
  }

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="font-pixel text-base tracking-wide text-ink">Browse quests</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Everything live today, including today&apos;s and this week&apos;s exclusives.
        </p>
      </div>

      <div className="flex w-full max-w-3xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategory("all")}
            className={`border-2 border-border px-3 py-1 font-pixel text-[9px] tracking-wide transition-colors duration-150 ${
              category === "all"
                ? "bg-accent text-accent-content"
                : "bg-surface-raised text-ink-muted hover:text-ink"
            }`}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`border-2 border-border px-3 py-1 font-pixel text-[9px] uppercase tracking-wide transition-colors duration-150 ${
                category === cat
                  ? "bg-accent text-accent-content"
                  : "bg-surface-raised text-ink-muted hover:text-ink"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <button
          onClick={() => setSort(sort === "points-desc" ? "points-asc" : "points-desc")}
          className="border-2 border-border px-3 py-1 font-pixel text-[9px] tracking-wide text-ink-muted hover:text-ink"
        >
          Points: {sort === "points-desc" ? "High to low" : "Low to high"}
        </button>
      </div>

      {loaded ? (
        <div className="grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
          {visible.map((lq) => (
            <QuestCard
              key={`${lq.tier}-${lq.quest.id}`}
              quest={lq.quest}
              tier={lq.tier}
              awardedPoints={awardedPointsFor(lq.quest, lq.tier)}
              onComplete={() => handleComplete(lq)}
              justCompleted={false}
              locked={
                lq.tier !== "regular" &&
                lq.periodKey !== null &&
                isCompletedInPeriod(completions, lq.quest.id, lq.tier, lq.periodKey)
              }
              compact
            />
          ))}
        </div>
      ) : (
        <div className="h-64 w-full max-w-3xl animate-pulse rounded-card border-4 border-border bg-surface-raised" />
      )}
    </div>
  );
}
