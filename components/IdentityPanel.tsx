"use client";

import { useState } from "react";
import { Profile, CharacterAppearance, EquippedItems } from "@/lib/types";
import { SKIN_TONES, HAIR_COLORS } from "@/lib/characterAppearance";
import CharacterPreview from "./CharacterPreview";

interface IdentityPanelProps {
  profile: Profile;
  onUpdateProfile: (profile: Profile) => void;
  appearance: CharacterAppearance;
  onUpdateAppearance: (appearance: CharacterAppearance) => void;
  equippedItems: EquippedItems;
}

export default function IdentityPanel({
  profile,
  onUpdateProfile,
  appearance,
  onUpdateAppearance,
  equippedItems,
}: IdentityPanelProps) {
  const [name, setName] = useState(profile.name);

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4 border-4 border-border bg-surface-raised p-6">
      <CharacterPreview appearance={appearance} equippedItems={equippedItems} />

      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => name.trim() && onUpdateProfile({ name: name.trim() })}
        aria-label="Your name"
        className="w-full border-2 border-border bg-surface px-3 py-2 text-sm text-ink"
      />

      <div className="flex w-full flex-col gap-2">
        <span className="text-xs font-semibold uppercase text-ink-muted">Skin tone</span>
        <div className="flex gap-2">
          {SKIN_TONES.map((tone) => (
            <button
              key={tone}
              type="button"
              onClick={() => onUpdateAppearance({ ...appearance, skinTone: tone })}
              aria-label={`Skin tone ${tone}`}
              style={{ backgroundColor: tone }}
              className={`h-7 w-7 border-2 ${appearance.skinTone === tone ? "border-accent" : "border-border"}`}
            />
          ))}
        </div>
      </div>

      <div className="flex w-full flex-col gap-2">
        <span className="text-xs font-semibold uppercase text-ink-muted">Hair color</span>
        <div className="flex gap-2">
          {HAIR_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => onUpdateAppearance({ ...appearance, hairColor: color })}
              aria-label={`Hair color ${color}`}
              style={{ backgroundColor: color }}
              className={`h-7 w-7 border-2 ${appearance.hairColor === color ? "border-accent" : "border-border"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
