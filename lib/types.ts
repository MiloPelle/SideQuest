export type QuestCategory =
  | "travel"
  | "social"
  | "creative"
  | "adventure"
  | "wellness"
  | "learning";

export type Difficulty = "easy" | "medium" | "hard";

export type QuestTier = "regular" | "daily" | "weekly" | "team";

export interface Quest {
  id: string;
  title: string;
  description: string;
  category: QuestCategory;
  points: number;
  difficulty: Difficulty;
  source: "curated" | "user";
  createdBy: string | null;
  createdAt: string;
  isActive: boolean;
}

export interface Player {
  id: string;
  name: string;
  avatar?: string;
  points: number;
  isCurrentUser: boolean;
}

export interface Completion {
  id: string;
  questId: string;
  playerId: string;
  completedAt: string;
  pointsAwarded: number;
  tier: QuestTier;
  periodKey: string | null;
}

export interface TeamMember {
  id: string;
  name: string;
  emoji: string;
  initialPoints: number;
  pointsPerHour: number;
  joinedAt: string;
}

export interface Team {
  id: string;
  name: string;
  emoji: string;
  basePoints: number;
  isCustom: boolean;
  members: TeamMember[];
}

export interface ChatMessage {
  id: string;
  teamId: string;
  text: string;
  sentAt: string;
}

export interface Profile {
  name: string;
}

export type CharacterSlot = "hat" | "outfit" | "accessory";

export interface CharacterAppearance {
  skinTone: string;
  hairColor: string;
}

export interface CharacterItem {
  id: string;
  slot: CharacterSlot;
  label: string;
  cost: number;
  unlockSource: "achievement" | "shop";
  color: "accent" | "exclusive" | `cat-${QuestCategory}`;
}

export interface OwnedItem {
  itemId: string;
  source: "achievement" | "shop";
  unlockedAt: string;
}

export type EquippedItems = Record<CharacterSlot, string | null>;

export type AchievementTier = 1 | 2 | 3;

export type AchievementTrack = "points" | "completions" | "category" | "streak" | "first";

export interface Achievement {
  id: string;
  track: AchievementTrack;
  tier?: AchievementTier;
  label: string;
  description: string;
  grantsItemId?: string;
}
