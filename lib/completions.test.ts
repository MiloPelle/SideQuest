import { describe, expect, it } from "vitest";
import { isCompletedInPeriod } from "./completions";
import { Completion } from "./types";

function makeCompletion(overrides: Partial<Completion> = {}): Completion {
  return {
    id: "c1",
    questId: "travel-3",
    playerId: "you",
    completedAt: "2026-07-20T12:00:00.000Z",
    pointsAwarded: 15,
    tier: "daily",
    periodKey: "2026-07-20",
    ...overrides,
  };
}

describe("isCompletedInPeriod", () => {
  it("returns true for a matching questId/tier/periodKey", () => {
    const completions = [makeCompletion()];
    expect(isCompletedInPeriod(completions, "travel-3", "daily", "2026-07-20")).toBe(true);
  });

  it("returns false for a different quest", () => {
    const completions = [makeCompletion()];
    expect(isCompletedInPeriod(completions, "travel-1", "daily", "2026-07-20")).toBe(false);
  });

  it("returns false for a different period", () => {
    const completions = [makeCompletion({ periodKey: "2026-07-19" })];
    expect(isCompletedInPeriod(completions, "travel-3", "daily", "2026-07-20")).toBe(false);
  });

  it("returns false for a different tier", () => {
    const completions = [makeCompletion({ tier: "daily", periodKey: "2026-07-20" })];
    expect(isCompletedInPeriod(completions, "travel-3", "weekly", "2950")).toBe(false);
  });

  it("returns false against an empty completions list", () => {
    expect(isCompletedInPeriod([], "travel-3", "daily", "2026-07-20")).toBe(false);
  });
});
