import { describe, expect, it } from "vitest";
import { getSpendableBalance } from "./wallet";
import { OwnedItem } from "./types";

describe("getSpendableBalance", () => {
  it("equals totalPoints when nothing is owned", () => {
    expect(getSpendableBalance(200, [])).toBe(200);
  });

  it("is unaffected by achievement-granted items", () => {
    const owned: OwnedItem[] = [{ itemId: "item-hat-points", source: "achievement", unlockedAt: "2026-07-20T00:00:00.000Z" }];
    expect(getSpendableBalance(200, owned)).toBe(200);
  });

  it("subtracts the cost of shop-purchased items", () => {
    const owned: OwnedItem[] = [
      { itemId: "item-hat-shop-1", source: "shop", unlockedAt: "2026-07-20T00:00:00.000Z" }, // cost 40
      { itemId: "item-outfit-shop-2", source: "shop", unlockedAt: "2026-07-20T00:00:00.000Z" }, // cost 90
    ];
    expect(getSpendableBalance(200, owned)).toBe(70);
  });

  it("treats an unknown itemId's cost as 0", () => {
    const owned: OwnedItem[] = [{ itemId: "nonexistent", source: "shop", unlockedAt: "2026-07-20T00:00:00.000Z" }];
    expect(getSpendableBalance(200, owned)).toBe(200);
  });
});
