import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS, computeEarnedAchievements, getLongestStreak } from "./achievements";
import { Completion, QuestTier } from "./types";

function completion(id: string, completedAt: string, overrides: Partial<Completion> = {}): Completion {
  return {
    id,
    questId: "travel-1",
    playerId: "you",
    completedAt,
    pointsAwarded: 10,
    tier: "regular",
    periodKey: null,
    ...overrides,
  };
}

describe("ACHIEVEMENTS catalog", () => {
  it("has 30 entries: 3 points + 3 completions + 3 streak + 3 firsts + 18 category (6x3)", () => {
    expect(ACHIEVEMENTS).toHaveLength(30);
  });

  it("has a unique id for every achievement", () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("getLongestStreak", () => {
  it("returns 0 for no completions", () => {
    expect(getLongestStreak([])).toBe(0);
  });

  it("returns 1 for a single completion", () => {
    expect(getLongestStreak([completion("c1", new Date(2026, 6, 20, 9).toISOString())])).toBe(1);
  });

  it("counts consecutive days", () => {
    const completions = [
      completion("c1", new Date(2026, 6, 18, 9).toISOString()),
      completion("c2", new Date(2026, 6, 19, 9).toISOString()),
      completion("c3", new Date(2026, 6, 20, 9).toISOString()),
    ];
    expect(getLongestStreak(completions)).toBe(3);
  });

  it("resets after a gap", () => {
    const completions = [
      completion("c1", new Date(2026, 6, 18, 9).toISOString()),
      completion("c2", new Date(2026, 6, 19, 9).toISOString()),
      completion("c3", new Date(2026, 6, 21, 9).toISOString()),
    ];
    expect(getLongestStreak(completions)).toBe(2);
  });

  it("dedupes multiple completions on the same day", () => {
    const completions = [
      completion("c1", new Date(2026, 6, 20, 9).toISOString()),
      completion("c2", new Date(2026, 6, 20, 15).toISOString()),
    ];
    expect(getLongestStreak(completions)).toBe(1);
  });
});

describe("computeEarnedAchievements", () => {
  it("earns points-1 only, at 150 points with no completions", () => {
    expect(computeEarnedAchievements([], 150).map((a) => a.id)).toEqual(["points-1"]);
  });

  it("earns completions-1 plus category-travel tiers 1 and 2, at 10 same-day travel completions", () => {
    const completions = Array.from({ length: 10 }, (_, i) =>
      completion(`c${i}`, new Date(2026, 6, 20, 9 + i).toISOString())
    );
    expect(computeEarnedAchievements(completions, 0).map((a) => a.id)).toEqual([
      "completions-1",
      "category-travel-1",
      "category-travel-2",
    ]);
  });

  it("earns streak-1 for 3 consecutive days across different categories", () => {
    const completions = [
      completion("c1", new Date(2026, 6, 18, 9).toISOString(), { questId: "travel-1" }),
      completion("c2", new Date(2026, 6, 19, 9).toISOString(), { questId: "social-1" }),
      completion("c3", new Date(2026, 6, 20, 9).toISOString(), { questId: "creative-1" }),
    ];
    expect(computeEarnedAchievements(completions, 0).map((a) => a.id)).toEqual(["streak-1"]);
  });

  it("earns first-daily only when a daily-tier completion exists", () => {
    const completions = [completion("c1", new Date(2026, 6, 20, 9).toISOString(), { tier: "daily" as QuestTier })];
    expect(computeEarnedAchievements(completions, 0).map((a) => a.id)).toEqual(["first-daily"]);
  });

  it("earns first-weekly only when a weekly-tier completion exists", () => {
    const completions = [completion("c1", new Date(2026, 6, 20, 9).toISOString(), { tier: "weekly" as QuestTier })];
    expect(computeEarnedAchievements(completions, 0).map((a) => a.id)).toEqual(["first-weekly"]);
  });

  it("earns first-team only when a team-tier completion exists", () => {
    const completions = [completion("c1", new Date(2026, 6, 20, 9).toISOString(), { tier: "team" as QuestTier })];
    expect(computeEarnedAchievements(completions, 0).map((a) => a.id)).toEqual(["first-team"]);
  });

  it("earns nothing for zero points and zero completions", () => {
    expect(computeEarnedAchievements([], 0)).toEqual([]);
  });
});
