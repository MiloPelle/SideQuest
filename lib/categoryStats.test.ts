import { describe, expect, it } from "vitest";
import { getCategoryPoints, getCategoryCompletionCounts } from "./categoryStats";
import { Completion } from "./types";

const completions: Completion[] = [
  { id: "c1", questId: "travel-1", playerId: "you", completedAt: "2026-07-18T09:00:00.000Z", pointsAwarded: 10, tier: "regular", periodKey: null },
  { id: "c2", questId: "travel-2", playerId: "you", completedAt: "2026-07-19T09:00:00.000Z", pointsAwarded: 15, tier: "daily", periodKey: "2026-07-19" },
  { id: "c3", questId: "social-1", playerId: "you", completedAt: "2026-07-20T09:00:00.000Z", pointsAwarded: 10, tier: "regular", periodKey: null },
  { id: "c4", questId: "nonexistent-quest", playerId: "you", completedAt: "2026-07-20T09:00:00.000Z", pointsAwarded: 999, tier: "regular", periodKey: null },
];

describe("getCategoryPoints", () => {
  it("sums pointsAwarded per category, ignoring unknown quest ids", () => {
    expect(getCategoryPoints(completions)).toEqual({
      travel: 25,
      social: 10,
      creative: 0,
      adventure: 0,
      wellness: 0,
      learning: 0,
    });
  });

  it("returns all-zero for no completions", () => {
    expect(getCategoryPoints([])).toEqual({
      travel: 0,
      social: 0,
      creative: 0,
      adventure: 0,
      wellness: 0,
      learning: 0,
    });
  });
});

describe("getCategoryCompletionCounts", () => {
  it("counts completions per category, ignoring unknown quest ids", () => {
    expect(getCategoryCompletionCounts(completions)).toEqual({
      travel: 2,
      social: 1,
      creative: 0,
      adventure: 0,
      wellness: 0,
      learning: 0,
    });
  });
});
