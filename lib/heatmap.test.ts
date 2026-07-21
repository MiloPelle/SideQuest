import { describe, expect, it } from "vitest";
import { getHeatmapWeeks } from "./heatmap";
import { getDateKey } from "./quests";
import { Completion } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

function completion(id: string, completedAt: string): Completion {
  return { id, questId: "travel-1", playerId: "you", completedAt, pointsAwarded: 10, tier: "regular", periodKey: null };
}

describe("getHeatmapWeeks", () => {
  const now = new Date(2026, 6, 20, 12, 0, 0);

  it("returns 12 weeks of 7 days each", () => {
    const weeks = getHeatmapWeeks([], now);
    expect(weeks).toHaveLength(12);
    weeks.forEach((week) => expect(week).toHaveLength(7));
  });

  it("places today as the last day of the last week", () => {
    const weeks = getHeatmapWeeks([completion("c1", new Date(2026, 6, 20, 9, 0, 0).toISOString())], now);
    const lastDay = weeks[11][6];
    expect(lastDay.date).toBe(getDateKey(now));
    expect(lastDay.count).toBe(1);
  });

  it("counts multiple completions on the same day", () => {
    const completions = [
      completion("c1", new Date(2026, 6, 19, 9, 0, 0).toISOString()),
      completion("c2", new Date(2026, 6, 19, 15, 0, 0).toISOString()),
    ];
    const weeks = getHeatmapWeeks(completions, now);
    const yesterday = weeks[11][5];
    expect(yesterday.date).toBe(getDateKey(new Date(now.getTime() - DAY_MS)));
    expect(yesterday.count).toBe(2);
  });

  it("the first day of the grid is 83 days before now", () => {
    const weeks = getHeatmapWeeks([], now);
    expect(weeks[0][0].date).toBe(getDateKey(new Date(now.getTime() - 83 * DAY_MS)));
  });

  it("excludes completions older than the 84-day window", () => {
    const completions = [completion("old", new Date(2025, 0, 1, 9, 0, 0).toISOString())];
    const weeks = getHeatmapWeeks(completions, now);
    const total = weeks.flat().reduce((sum, d) => sum + d.count, 0);
    expect(total).toBe(0);
  });
});
