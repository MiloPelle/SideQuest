import { describe, expect, it } from "vitest";
import {
  QUESTS,
  awardedPointsFor,
  getDailyExclusiveQuests,
  getDateKey,
  getRegularPool,
  getTeamExclusiveQuest,
  getWeekKey,
  getWeeklyExclusiveQuest,
  pickRandomQuest,
  TEAM_BONUS_MULTIPLIER,
} from "./quests";

describe("getDateKey", () => {
  it("formats a local date as YYYY-MM-DD", () => {
    expect(getDateKey(new Date(2026, 6, 20))).toBe("2026-07-20");
  });
});

describe("getWeekKey", () => {
  it("returns the same key for two dates in the same 7-day bucket", () => {
    const a = getWeekKey(new Date(2026, 6, 20));
    const b = getWeekKey(new Date(2026, 6, 21));
    expect(a).toBe(b);
  });

  it("returns a different key a week later", () => {
    const a = getWeekKey(new Date(2026, 6, 20));
    const b = getWeekKey(new Date(2026, 6, 27));
    expect(a).not.toBe(b);
  });
});

describe("getDailyExclusiveQuests", () => {
  it("picks the same 3 quests for 2026-07-20 every time", () => {
    const date = new Date(2026, 6, 20);
    const ids = getDailyExclusiveQuests(date).map((q) => q.id);
    expect(ids).toEqual(["travel-3", "adventure-4", "wellness-3"]);
  });

  it("picks a different set on a different day", () => {
    const today = getDailyExclusiveQuests(new Date(2026, 6, 20)).map((q) => q.id);
    const tomorrow = getDailyExclusiveQuests(new Date(2026, 6, 21)).map((q) => q.id);
    expect(tomorrow).not.toEqual(today);
  });
});

describe("getWeeklyExclusiveQuest", () => {
  it("picks creative-2 for the week of 2026-07-20", () => {
    expect(getWeeklyExclusiveQuest(new Date(2026, 6, 20)).id).toBe("creative-2");
  });

  it("never matches that day's daily exclusives", () => {
    const date = new Date(2026, 6, 20);
    const dailyIds = getDailyExclusiveQuests(date).map((q) => q.id);
    const weeklyId = getWeeklyExclusiveQuest(date).id;
    expect(dailyIds).not.toContain(weeklyId);
  });
});

describe("getRegularPool", () => {
  it("excludes today's 4 exclusive quests", () => {
    const date = new Date(2026, 6, 20);
    const regular = getRegularPool(date);
    expect(regular).toHaveLength(QUESTS.length - 4);
    const regularIds = new Set(regular.map((q) => q.id));
    expect(regularIds.has("travel-3")).toBe(false);
    expect(regularIds.has("adventure-4")).toBe(false);
    expect(regularIds.has("wellness-3")).toBe(false);
    expect(regularIds.has("creative-2")).toBe(false);
  });
});

describe("pickRandomQuest", () => {
  it("returns an item from the given pool", () => {
    const pool = QUESTS.slice(0, 3);
    const picked = pickRandomQuest(pool);
    expect(pool.map((q) => q.id)).toContain(picked.id);
  });

  it("excludes the given id when the pool has other options", () => {
    const pool = QUESTS.slice(0, 2);
    const picked = pickRandomQuest(pool, pool[0].id);
    expect(picked.id).toBe(pool[1].id);
  });
});

describe("awardedPointsFor", () => {
  const easyQuest = QUESTS.find((q) => q.id === "travel-1")!;

  it("returns base points for a regular quest", () => {
    expect(awardedPointsFor(easyQuest, "regular")).toBe(10);
  });

  it("applies the 1.5x daily bonus, rounded", () => {
    expect(awardedPointsFor(easyQuest, "daily")).toBe(15);
  });

  it("applies the 3x weekly bonus", () => {
    expect(awardedPointsFor(easyQuest, "weekly")).toBe(30);
  });
});

describe("getTeamExclusiveQuest", () => {
  it("picks adventure-1 for team-otters on 2026-07-20", () => {
    const date = new Date(2026, 6, 20);
    expect(getTeamExclusiveQuest("team-otters", date).id).toBe("adventure-1");
  });

  it("picks a different quest for a different team on the same day", () => {
    const date = new Date(2026, 6, 20);
    expect(getTeamExclusiveQuest("team-foxes", date).id).toBe("learning-4");
  });

  it("never matches that day's daily or weekly exclusives", () => {
    const date = new Date(2026, 6, 20);
    const dailyIds = getDailyExclusiveQuests(date).map((q) => q.id);
    const weeklyId = getWeeklyExclusiveQuest(date).id;
    const teamQuestId = getTeamExclusiveQuest("team-otters", date).id;
    expect(dailyIds).not.toContain(teamQuestId);
    expect(teamQuestId).not.toBe(weeklyId);
  });
});

describe("awardedPointsFor team tier", () => {
  it("applies the 2x team bonus, rounded", () => {
    const easyQuest = QUESTS.find((q) => q.id === "travel-1")!;
    expect(TEAM_BONUS_MULTIPLIER).toBe(2);
    expect(awardedPointsFor(easyQuest, "team")).toBe(20);
  });
});
