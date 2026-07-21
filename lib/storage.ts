import {
  ChatMessage,
  Completion,
  Team,
  TeamMember,
  Profile,
  CharacterAppearance,
  OwnedItem,
  EquippedItems,
} from "./types";

const COMPLETIONS_KEY = "sidequest_completions";
const COMPLETIONS_CHANGED_EVENT = "sidequest:completions-changed";
const TEAM_KEY = "sidequest_team";
const TEAM_CHANGED_EVENT = "sidequest:team-changed";

export function loadCompletions(): Completion[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(COMPLETIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCompletions(completions: Completion[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(COMPLETIONS_KEY, JSON.stringify(completions));
  window.dispatchEvent(new Event(COMPLETIONS_CHANGED_EVENT));
}

export function loadTeamId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TEAM_KEY);
}

export function saveTeamId(teamId: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TEAM_KEY, teamId);
  window.dispatchEvent(new Event(TEAM_CHANGED_EVENT));
}

const THEME_KEY = "sidequest_theme";
const THEME_CHANGED_EVENT = "sidequest:theme-changed";

export type Theme = "dark" | "light";

export function loadTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  return window.localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
}

export function saveTheme(theme: Theme): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(THEME_KEY, theme);
  window.dispatchEvent(new Event(THEME_CHANGED_EVENT));
}

const CUSTOM_TEAMS_KEY = "sidequest_custom_teams";
const CUSTOM_TEAMS_CHANGED_EVENT = "sidequest:custom-teams-changed";

export function loadCustomTeams(): Team[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_TEAMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomTeams(teams: Team[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CUSTOM_TEAMS_KEY, JSON.stringify(teams));
  window.dispatchEvent(new Event(CUSTOM_TEAMS_CHANGED_EVENT));
}

const TEAM_MEMBERS_KEY = "sidequest_team_members";
const TEAM_MEMBERS_CHANGED_EVENT = "sidequest:team-members-changed";

export function loadTeamMembers(): Record<string, TeamMember[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(TEAM_MEMBERS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveTeamMembers(memberMap: Record<string, TeamMember[]>): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TEAM_MEMBERS_KEY, JSON.stringify(memberMap));
  window.dispatchEvent(new Event(TEAM_MEMBERS_CHANGED_EVENT));
}

const CHAT_KEY = "sidequest_chat";
const CHAT_CHANGED_EVENT = "sidequest:chat-changed";

export function loadChatMessages(): Record<string, ChatMessage[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CHAT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveChatMessages(chatMap: Record<string, ChatMessage[]>): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CHAT_KEY, JSON.stringify(chatMap));
  window.dispatchEvent(new Event(CHAT_CHANGED_EVENT));
}

const PROFILE_KEY = "sidequest_profile";
const PROFILE_CHANGED_EVENT = "sidequest:profile-changed";

export function loadProfile(): Profile {
  if (typeof window === "undefined") return { name: "You" };
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return { name: "You" };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.name === "string" ? parsed : { name: "You" };
  } catch {
    return { name: "You" };
  }
}

export function saveProfile(profile: Profile): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  window.dispatchEvent(new Event(PROFILE_CHANGED_EVENT));
}

const CHARACTER_APPEARANCE_KEY = "sidequest_character_appearance";
const CHARACTER_APPEARANCE_CHANGED_EVENT = "sidequest:character-appearance-changed";
const DEFAULT_APPEARANCE_FALLBACK: CharacterAppearance = { skinTone: "#e0ac69", hairColor: "#2c222b" };

export function loadCharacterAppearance(): CharacterAppearance {
  if (typeof window === "undefined") return DEFAULT_APPEARANCE_FALLBACK;
  try {
    const raw = window.localStorage.getItem(CHARACTER_APPEARANCE_KEY);
    if (!raw) return DEFAULT_APPEARANCE_FALLBACK;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.skinTone === "string" && typeof parsed.hairColor === "string"
      ? parsed
      : DEFAULT_APPEARANCE_FALLBACK;
  } catch {
    return DEFAULT_APPEARANCE_FALLBACK;
  }
}

export function saveCharacterAppearance(appearance: CharacterAppearance): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CHARACTER_APPEARANCE_KEY, JSON.stringify(appearance));
  window.dispatchEvent(new Event(CHARACTER_APPEARANCE_CHANGED_EVENT));
}

const SEEN_ACHIEVEMENTS_KEY = "sidequest_seen_achievements";
const SEEN_ACHIEVEMENTS_CHANGED_EVENT = "sidequest:seen-achievements-changed";

export function loadSeenAchievements(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SEEN_ACHIEVEMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSeenAchievements(ids: string[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SEEN_ACHIEVEMENTS_KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event(SEEN_ACHIEVEMENTS_CHANGED_EVENT));
}

const OWNED_ITEMS_KEY = "sidequest_owned_items";
const OWNED_ITEMS_CHANGED_EVENT = "sidequest:owned-items-changed";

export function loadOwnedItems(): OwnedItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OWNED_ITEMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOwnedItems(items: OwnedItem[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(OWNED_ITEMS_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(OWNED_ITEMS_CHANGED_EVENT));
}

const EQUIPPED_ITEMS_KEY = "sidequest_equipped_items";
const EQUIPPED_ITEMS_CHANGED_EVENT = "sidequest:equipped-items-changed";
const EMPTY_EQUIPPED_ITEMS: EquippedItems = { hat: null, outfit: null, accessory: null };

export function loadEquippedItems(): EquippedItems {
  if (typeof window === "undefined") return EMPTY_EQUIPPED_ITEMS;
  try {
    const raw = window.localStorage.getItem(EQUIPPED_ITEMS_KEY);
    if (!raw) return EMPTY_EQUIPPED_ITEMS;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : EMPTY_EQUIPPED_ITEMS;
  } catch {
    return EMPTY_EQUIPPED_ITEMS;
  }
}

export function saveEquippedItems(items: EquippedItems): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(EQUIPPED_ITEMS_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(EQUIPPED_ITEMS_CHANGED_EVENT));
}

export {
  COMPLETIONS_KEY,
  COMPLETIONS_CHANGED_EVENT,
  TEAM_KEY,
  TEAM_CHANGED_EVENT,
  THEME_KEY,
  THEME_CHANGED_EVENT,
  CUSTOM_TEAMS_KEY,
  CUSTOM_TEAMS_CHANGED_EVENT,
  TEAM_MEMBERS_KEY,
  TEAM_MEMBERS_CHANGED_EVENT,
  CHAT_KEY,
  CHAT_CHANGED_EVENT,
  PROFILE_KEY,
  PROFILE_CHANGED_EVENT,
  CHARACTER_APPEARANCE_KEY,
  CHARACTER_APPEARANCE_CHANGED_EVENT,
  SEEN_ACHIEVEMENTS_KEY,
  SEEN_ACHIEVEMENTS_CHANGED_EVENT,
  OWNED_ITEMS_KEY,
  OWNED_ITEMS_CHANGED_EVENT,
  EQUIPPED_ITEMS_KEY,
  EQUIPPED_ITEMS_CHANGED_EVENT,
};
