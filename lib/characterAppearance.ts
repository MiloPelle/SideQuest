import { CharacterAppearance } from "./types";

export const SKIN_TONES: string[] = ["#8d5524", "#c68642", "#e0ac69", "#f1c27d", "#ffdbac"];
export const HAIR_COLORS: string[] = ["#090806", "#2c222b", "#71491e", "#b55239", "#dcd0ba"];

export const DEFAULT_APPEARANCE: CharacterAppearance = {
  skinTone: SKIN_TONES[2],
  hairColor: HAIR_COLORS[1],
};
