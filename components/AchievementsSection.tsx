"use client";

import { useState } from "react";
import { Achievement } from "@/lib/types";
import { HeatmapDay } from "@/lib/heatmap";

interface AchievementsSectionProps {
  earned: Achievement[];
  heatmapWeeks: HeatmapDay[][];
  justUnlockedIds: string[];
}

function tierClasses(achievement: Achievement): string {
  if (!achievement.tier) return "border-exclusive bg-exclusive-wash text-exclusive";
  if (achievement.tier === 3) return "border-accent bg-accent-wash text-accent";
  if (achievement.tier === 2) return "border-accent bg-accent-wash text-accent";
  return "border-accent text-accent";
}

function tierAnimation(achievement: Achievement, justUnlocked: boolean): string | undefined {
  const animations: string[] = [];
  if (achievement.tier === 3) animations.push("glow-pulse-accent 1.6s ease-out infinite");
  if (justUnlocked) animations.push("screen-shake-big 350ms ease-out both");
  return animations.length > 0 ? animations.join(", ") : undefined;
}

export default function AchievementsSection({ earned, heatmapWeeks, justUnlockedIds }: AchievementsSectionProps) {
  const [celebrating] = useState(() => new Set(justUnlockedIds));

  return (
    <div className="flex w-full max-w-md flex-col gap-4 border-4 border-border bg-surface-raised p-6">
      <div>
        <h2 className="mb-3 font-pixel text-[11px] text-ink">Achievements ({earned.length})</h2>
        {earned.length === 0 ? (
          <p className="text-sm text-ink-muted">Complete quests to start earning badges.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {earned.map((achievement) => (
              <span
                key={achievement.id}
                title={achievement.description}
                style={{ animation: tierAnimation(achievement, celebrating.has(achievement.id)) }}
                className={`border-2 px-2 py-1 text-xs font-semibold ${tierClasses(achievement)}`}
              >
                {achievement.label}
              </span>
            ))}
          </div>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase text-ink-muted">Last 12 weeks</h3>
        <div className="grid grid-flow-col grid-rows-7 gap-1">
          {heatmapWeeks.flatMap((week, weekIndex) =>
            week.map((day, dayIndex) => (
              <div
                key={`${weekIndex}-${dayIndex}`}
                title={`${day.date}: ${day.count} completion${day.count === 1 ? "" : "s"}`}
                className={`h-3 w-3 border border-border ${
                  day.count === 0 ? "bg-surface" : day.count === 1 ? "bg-accent-wash" : "bg-accent"
                }`}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
