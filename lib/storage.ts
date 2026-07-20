import { Completion } from "./types";

const COMPLETIONS_KEY = "sidequest_completions";
const COMPLETIONS_CHANGED_EVENT = "sidequest:completions-changed";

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

export { COMPLETIONS_KEY, COMPLETIONS_CHANGED_EVENT };
