import { CharacterAppearance, EquippedItems } from "@/lib/types";
import { getCharacterItem, CHARACTER_ITEM_COLOR_VAR } from "@/lib/characterItems";

interface CharacterPreviewProps {
  appearance: CharacterAppearance;
  equippedItems: EquippedItems;
}

export default function CharacterPreview({ appearance, equippedItems }: CharacterPreviewProps) {
  const hat = equippedItems.hat ? getCharacterItem(equippedItems.hat) : undefined;
  const outfit = equippedItems.outfit ? getCharacterItem(equippedItems.outfit) : undefined;
  const accessory = equippedItems.accessory ? getCharacterItem(equippedItems.accessory) : undefined;

  return (
    <svg
      viewBox="0 0 40 56"
      className="h-40 w-28 border-4 border-border bg-surface-raised"
      role="img"
      aria-label="Your character"
    >
      <rect x="12" y="44" width="16" height="10" fill="var(--ink-500)" />
      <rect
        x="10"
        y="24"
        width="20"
        height="20"
        fill={outfit ? CHARACTER_ITEM_COLOR_VAR[outfit.color] : "var(--ink-700)"}
      />
      <rect x="13" y="6" width="14" height="14" fill={appearance.skinTone} />
      <rect x="12" y="4" width="16" height="6" fill={appearance.hairColor} />
      {hat ? <rect x="10" y="0" width="20" height="6" fill={CHARACTER_ITEM_COLOR_VAR[hat.color]} /> : null}
      {accessory ? (
        <rect x="30" y="28" width="7" height="7" fill={CHARACTER_ITEM_COLOR_VAR[accessory.color]} />
      ) : null}
    </svg>
  );
}
