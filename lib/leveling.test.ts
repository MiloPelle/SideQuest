import { describe, expect, it } from "vitest";
import { getLevelInfo, LEVEL_TITLES } from "./leveling";

describe("getLevelInfo", () => {
  it("starts at level 1, Novice Wanderer, with zero points", () => {
    expect(getLevelInfo(0)).toEqual({ level: 1, title: "Novice Wanderer", progress: 0, pointsToNext: 100 });
  });

  it("computes level and progress from points within a level", () => {
    expect(getLevelInfo(250)).toEqual({ level: 3, title: "Novice Wanderer", progress: 50, pointsToNext: 50 });
  });

  it("crosses into Restless Explorer at level 5 (400 points)", () => {
    expect(getLevelInfo(400).level).toBe(5);
    expect(getLevelInfo(400).title).toBe("Restless Explorer");
  });

  it("stays Novice Wanderer just below level 5 (399 points)", () => {
    expect(getLevelInfo(399).level).toBe(4);
    expect(getLevelInfo(399).title).toBe("Novice Wanderer");
  });

  it("reaches Seasoned Adventurer at level 10 (900 points)", () => {
    expect(getLevelInfo(900).title).toBe("Seasoned Adventurer");
  });

  it("reaches Quest Master at level 25 and stays there beyond it", () => {
    expect(getLevelInfo(2400).title).toBe("Quest Master");
    expect(getLevelInfo(5000).title).toBe("Quest Master");
  });

  it("has 6 title brackets", () => {
    expect(LEVEL_TITLES).toHaveLength(6);
  });
});
