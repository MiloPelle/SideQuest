import { CharacterAppearance } from "@/lib/types";
import { getCharacterItem, CHARACTER_ITEM_COLOR_VAR } from "@/lib/characterItems";

interface CharacterFaceIconProps {
  appearance: CharacterAppearance;
  hatItemId: string | null;
}

export default function CharacterFaceIcon({ appearance, hatItemId }: CharacterFaceIconProps) {
  const hat = hatItemId ? getCharacterItem(hatItemId) : undefined;

  return (
    <svg viewBox="0 0 20 20" className="h-6 w-6 shrink-0" role="img" aria-label="Your avatar">
      <rect x="3" y="6" width="14" height="14" fill={appearance.skinTone} />
      <rect x="2" y="4" width="16" height="6" fill={appearance.hairColor} />
      {hat ? <rect x="1" y="0" width="18" height="5" fill={CHARACTER_ITEM_COLOR_VAR[hat.color]} /> : null}
    </svg>
  );
}
