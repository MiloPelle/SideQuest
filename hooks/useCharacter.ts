"use client";

import { useCallback, useEffect, useState } from "react";
import { CharacterAppearance, CharacterSlot, EquippedItems, OwnedItem } from "@/lib/types";
import { getCharacterItem } from "@/lib/characterItems";
import {
  loadCharacterAppearance,
  saveCharacterAppearance,
  CHARACTER_APPEARANCE_KEY,
  CHARACTER_APPEARANCE_CHANGED_EVENT,
  loadOwnedItems,
  saveOwnedItems,
  OWNED_ITEMS_KEY,
  OWNED_ITEMS_CHANGED_EVENT,
  loadEquippedItems,
  saveEquippedItems,
  EQUIPPED_ITEMS_KEY,
  EQUIPPED_ITEMS_CHANGED_EVENT,
} from "@/lib/storage";

const FALLBACK_APPEARANCE: CharacterAppearance = { skinTone: "#e0ac69", hairColor: "#2c222b" };
const FALLBACK_EQUIPPED: EquippedItems = { hat: null, outfit: null, accessory: null };

export function useCharacter() {
  const [appearance, setAppearance] = useState<CharacterAppearance>(FALLBACK_APPEARANCE);
  const [ownedItems, setOwnedItems] = useState<OwnedItem[]>([]);
  const [equippedItems, setEquippedItems] = useState<EquippedItems>(FALLBACK_EQUIPPED);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // localStorage is unavailable during SSR, so the real value can only be read client-side.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAppearance(loadCharacterAppearance());
    setOwnedItems(loadOwnedItems());
    setEquippedItems(loadEquippedItems());
    setLoaded(true);

    function refreshAppearance() {
      setAppearance(loadCharacterAppearance());
    }
    function refreshOwned() {
      setOwnedItems(loadOwnedItems());
    }
    function refreshEquipped() {
      setEquippedItems(loadEquippedItems());
    }
    function onStorage(e: StorageEvent) {
      if (e.key === CHARACTER_APPEARANCE_KEY) refreshAppearance();
      if (e.key === OWNED_ITEMS_KEY) refreshOwned();
      if (e.key === EQUIPPED_ITEMS_KEY) refreshEquipped();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(CHARACTER_APPEARANCE_CHANGED_EVENT, refreshAppearance);
    window.addEventListener(OWNED_ITEMS_CHANGED_EVENT, refreshOwned);
    window.addEventListener(EQUIPPED_ITEMS_CHANGED_EVENT, refreshEquipped);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CHARACTER_APPEARANCE_CHANGED_EVENT, refreshAppearance);
      window.removeEventListener(OWNED_ITEMS_CHANGED_EVENT, refreshOwned);
      window.removeEventListener(EQUIPPED_ITEMS_CHANGED_EVENT, refreshEquipped);
    };
  }, []);

  const updateAppearance = useCallback((next: CharacterAppearance) => {
    saveCharacterAppearance(next);
    setAppearance(next);
  }, []);

  const grantItem = useCallback(
    (itemId: string) => {
      if (ownedItems.some((o) => o.itemId === itemId)) return;
      const next: OwnedItem[] = [
        ...ownedItems,
        { itemId, source: "achievement", unlockedAt: new Date().toISOString() },
      ];
      saveOwnedItems(next);
      setOwnedItems(next);
    },
    [ownedItems]
  );

  const grantItems = useCallback((itemIds: string[]) => {
    setOwnedItems((prev) => {
      const have = new Set(prev.map((o) => o.itemId));
      const uniqueIds = [...new Set(itemIds)];
      const additions: OwnedItem[] = uniqueIds
        .filter((id) => !have.has(id))
        .map((itemId) => ({ itemId, source: "achievement", unlockedAt: new Date().toISOString() }));
      if (additions.length === 0) return prev;
      const next = [...prev, ...additions];
      saveOwnedItems(next);
      return next;
    });
  }, []);

  const purchaseItem = useCallback(
    (itemId: string) => {
      const item = getCharacterItem(itemId);
      if (!item || item.unlockSource !== "shop") return;
      if (ownedItems.some((o) => o.itemId === itemId)) return;
      const next: OwnedItem[] = [
        ...ownedItems,
        { itemId, source: "shop", unlockedAt: new Date().toISOString() },
      ];
      saveOwnedItems(next);
      setOwnedItems(next);
    },
    [ownedItems]
  );

  const equipItem = useCallback(
    (slot: CharacterSlot, itemId: string | null) => {
      const next: EquippedItems = { ...equippedItems, [slot]: itemId };
      saveEquippedItems(next);
      setEquippedItems(next);
    },
    [equippedItems]
  );

  return {
    appearance,
    ownedItems,
    equippedItems,
    updateAppearance,
    grantItem,
    grantItems,
    purchaseItem,
    equipItem,
    loaded,
  };
}
