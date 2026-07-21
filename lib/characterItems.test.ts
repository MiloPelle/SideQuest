import { describe, expect, it } from "vitest";
import { CHARACTER_ITEMS, CHARACTER_ITEM_COLOR_VAR, getCharacterItem } from "./characterItems";
import { ACHIEVEMENTS } from "./achievements";

describe("CHARACTER_ITEMS", () => {
  it("has a unique id for every item", () => {
    const ids = CHARACTER_ITEMS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every achievement-sourced item a zero cost", () => {
    CHARACTER_ITEMS.filter((i) => i.unlockSource === "achievement").forEach((i) => {
      expect(i.cost).toBe(0);
    });
  });

  it("gives every shop item a positive cost", () => {
    CHARACTER_ITEMS.filter((i) => i.unlockSource === "shop").forEach((i) => {
      expect(i.cost).toBeGreaterThan(0);
    });
  });

  it("has a color-var mapping for every item's color", () => {
    CHARACTER_ITEMS.forEach((i) => {
      expect(CHARACTER_ITEM_COLOR_VAR[i.color]).toBeDefined();
    });
  });
});

describe("getCharacterItem", () => {
  it("finds an item by id", () => {
    expect(getCharacterItem("item-hat-points")?.label).toBe("Golden Crown");
  });

  it("returns undefined for an unknown id", () => {
    expect(getCharacterItem("nonexistent")).toBeUndefined();
  });
});

describe("achievement grantsItemId integrity", () => {
  it("every grantsItemId on an achievement resolves to a real CHARACTER_ITEMS entry", () => {
    const granting = ACHIEVEMENTS.filter((a) => a.grantsItemId);
    expect(granting.length).toBeGreaterThan(0);
    granting.forEach((a) => {
      expect(getCharacterItem(a.grantsItemId!)).toBeDefined();
    });
  });

  it("every achievement-sourced CHARACTER_ITEMS entry is granted by exactly one achievement", () => {
    const achievementItemIds = CHARACTER_ITEMS.filter((i) => i.unlockSource === "achievement")
      .map((i) => i.id)
      .sort();
    const grantedIds = ACHIEVEMENTS.filter((a) => a.grantsItemId)
      .map((a) => a.grantsItemId)
      .sort();
    expect(grantedIds).toEqual(achievementItemIds);
  });
});
