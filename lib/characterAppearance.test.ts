import { describe, expect, it } from "vitest";
import { SKIN_TONES, HAIR_COLORS, DEFAULT_APPEARANCE } from "./characterAppearance";

describe("characterAppearance constants", () => {
  it("has at least 4 skin tones and 4 hair colors", () => {
    expect(SKIN_TONES.length).toBeGreaterThanOrEqual(4);
    expect(HAIR_COLORS.length).toBeGreaterThanOrEqual(4);
  });

  it("defaults to a valid skin tone and hair color", () => {
    expect(SKIN_TONES).toContain(DEFAULT_APPEARANCE.skinTone);
    expect(HAIR_COLORS).toContain(DEFAULT_APPEARANCE.hairColor);
  });

  it("has no duplicate swatches", () => {
    expect(new Set(SKIN_TONES).size).toBe(SKIN_TONES.length);
    expect(new Set(HAIR_COLORS).size).toBe(HAIR_COLORS.length);
  });
});
