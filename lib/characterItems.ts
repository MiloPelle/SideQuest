import { CharacterItem } from "./types";

export const CHARACTER_ITEMS: CharacterItem[] = [
  // achievement-granted (cost is unused but kept at 0 for clarity)
  { id: "item-hat-points", slot: "hat", label: "Golden Crown", cost: 0, unlockSource: "achievement", color: "accent" },
  { id: "item-accessory-completions", slot: "accessory", label: "Trophy Pin", cost: 0, unlockSource: "achievement", color: "accent" },
  { id: "item-hat-streak", slot: "hat", label: "Flame Cap", cost: 0, unlockSource: "achievement", color: "accent" },
  { id: "item-outfit-first-daily", slot: "outfit", label: "Dawn Cloak", cost: 0, unlockSource: "achievement", color: "exclusive" },
  { id: "item-hat-first-weekly", slot: "hat", label: "Victory Laurel", cost: 0, unlockSource: "achievement", color: "exclusive" },
  { id: "item-accessory-first-team", slot: "accessory", label: "Team Badge", cost: 0, unlockSource: "achievement", color: "exclusive" },
  { id: "item-outfit-travel", slot: "outfit", label: "Traveler's Cloak", cost: 0, unlockSource: "achievement", color: "cat-travel" },
  { id: "item-outfit-social", slot: "outfit", label: "Social Vest", cost: 0, unlockSource: "achievement", color: "cat-social" },
  { id: "item-outfit-creative", slot: "outfit", label: "Creative Smock", cost: 0, unlockSource: "achievement", color: "cat-creative" },
  { id: "item-outfit-adventure", slot: "outfit", label: "Adventure Gear", cost: 0, unlockSource: "achievement", color: "cat-adventure" },
  { id: "item-outfit-wellness", slot: "outfit", label: "Wellness Robe", cost: 0, unlockSource: "achievement", color: "cat-wellness" },
  { id: "item-outfit-learning", slot: "outfit", label: "Scholar's Robe", cost: 0, unlockSource: "achievement", color: "cat-learning" },

  // shop-only
  { id: "item-hat-shop-1", slot: "hat", label: "Straw Hat", cost: 40, unlockSource: "shop", color: "accent" },
  { id: "item-hat-shop-2", slot: "hat", label: "Party Hat", cost: 90, unlockSource: "shop", color: "exclusive" },
  { id: "item-outfit-shop-1", slot: "outfit", label: "Plain Tunic", cost: 40, unlockSource: "shop", color: "accent" },
  { id: "item-outfit-shop-2", slot: "outfit", label: "Fancy Suit", cost: 90, unlockSource: "shop", color: "exclusive" },
  { id: "item-accessory-shop-1", slot: "accessory", label: "Backpack", cost: 40, unlockSource: "shop", color: "accent" },
  { id: "item-accessory-shop-2", slot: "accessory", label: "Cape", cost: 90, unlockSource: "shop", color: "exclusive" },
];

export const CHARACTER_ITEM_COLOR_VAR: Record<CharacterItem["color"], string> = {
  accent: "var(--accent-500)",
  exclusive: "var(--exclusive-500)",
  "cat-travel": "var(--cat-travel)",
  "cat-social": "var(--cat-social)",
  "cat-creative": "var(--cat-creative)",
  "cat-adventure": "var(--cat-adventure)",
  "cat-wellness": "var(--cat-wellness)",
  "cat-learning": "var(--cat-learning)",
};

export function getCharacterItem(id: string): CharacterItem | undefined {
  return CHARACTER_ITEMS.find((item) => item.id === id);
}
