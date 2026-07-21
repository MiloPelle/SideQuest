import { describe, expect, it } from "vitest";
import { pickN, seededFloat } from "./seededRandom";

describe("pickN", () => {
  it("returns the requested number of items", () => {
    const items = ["a", "b", "c", "d", "e"];
    const result = pickN(items, 3, "seed-1");
    expect(result).toHaveLength(3);
  });

  it("returns distinct items with no duplicates", () => {
    const items = ["a", "b", "c", "d", "e"];
    const result = pickN(items, 5, "seed-2");
    expect(new Set(result).size).toBe(5);
  });

  it("is deterministic for the same seed", () => {
    const items = ["a", "b", "c", "d", "e", "f", "g", "h"];
    const first = pickN(items, 4, "2026-07-20");
    const second = pickN(items, 4, "2026-07-20");
    expect(second).toEqual(first);
  });

  it("differs across different seeds", () => {
    const items = ["a", "b", "c", "d", "e", "f", "g", "h"];
    const a = pickN(items, 4, "2026-07-20");
    const b = pickN(items, 4, "2026-07-21");
    expect(b).not.toEqual(a);
  });

  it("caps at the pool size when n exceeds it", () => {
    const items = ["a", "b"];
    const result = pickN(items, 5, "seed-3");
    expect(result).toHaveLength(2);
  });
});

describe("seededFloat", () => {
  it("returns a value within [min, max) for a given seed", () => {
    const value = seededFloat("seed-a", 10, 20);
    expect(value).toBeGreaterThanOrEqual(10);
    expect(value).toBeLessThan(20);
  });

  it("is deterministic for the same seed", () => {
    const first = seededFloat("seed-a", 10, 20);
    const second = seededFloat("seed-a", 10, 20);
    expect(second).toBe(first);
  });

  it("differs across different seeds", () => {
    const a = seededFloat("seed-a", 10, 20);
    const b = seededFloat("seed-b", 10, 20);
    expect(a).not.toBe(b);
  });

  it("matches the known value for seed-a scaled to [10, 20)", () => {
    expect(seededFloat("seed-a", 10, 20)).toBeCloseTo(14.480190398171544, 10);
  });
});
