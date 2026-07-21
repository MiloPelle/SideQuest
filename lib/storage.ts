import { ChatMessage, Completion, Team, TeamMember } from "./types";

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
};
