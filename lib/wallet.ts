import { OwnedItem } from "./types";
import { getCharacterItem } from "./characterItems";

export function getSpendableBalance(totalPoints: number, ownedItems: OwnedItem[]): number {
  const spent = ownedItems
    .filter((owned) => owned.source === "shop")
    .reduce((sum, owned) => sum + (getCharacterItem(owned.itemId)?.cost ?? 0), 0);
  return totalPoints - spent;
}
