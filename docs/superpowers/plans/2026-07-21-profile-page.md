# Profile Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `/profile` page — editable identity (name + a customizable pixel-art character avatar), a stats block (rank/team/level), a radar chart of category points, an achievement catalog with an activity heatmap, and a character customization + shop system, all client-side against existing `localStorage` data.

**Architecture:** New pure logic lives in `lib/` (leveling, category stats, heatmap, achievements, character appearance/items, wallet), each following the existing `QUESTS`/`TEAMS`-style constant-catalog pattern and covered by Vitest. Three new hooks (`useProfile`, `useCharacter`, `useAchievements`) follow the exact `useTheme`/`useTeam`/`useCustomTeams` load/save/event pattern already in the codebase. New presentational components are composed together in `app/profile/page.tsx`, mirroring how `app/teams/page.tsx` composes its hooks and components. Two existing files change shape: `lib/leaderboard.ts` and `lib/chat.ts` stop hardcoding `"You"`/`"⭐"` and take the real profile name instead.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind v4, Vitest. No new dependencies.

## Global Constraints

- Local-only, client-side, `localStorage`-backed — no backend, no new dependencies.
- Only pure functions in `lib/` that don't touch `window`/`localStorage` get Vitest coverage. Hooks and components are not unit-tested; they're verified via `tsc`/`lint` and manual/browser check.
- All new hooks follow the existing `load*`/`save*` + `*_KEY`/`*_CHANGED_EVENT` + `storage`/custom-event-listener pattern already used by `useTheme`, `useTeam`, `useCustomTeams`.
- UI chrome reuses only the existing design tokens (`accent`, `exclusive`, `success`, `cat-*`) — **except** character skin tone and hair color, which introduce one small dedicated illustration palette (explicit, narrow exception, per the amended spec).
- `totalPoints` (from `usePoints`) is never decremented by anything in this feature. Spendable balance for the shop is a derived value, computed fresh each render.
- `Profile.avatar` no longer exists — the avatar is the character (base appearance + equipped items), rendered full-size only on `/profile` and as a compact face icon everywhere else (currently just the leaderboard row).
- Spec reference: `docs/superpowers/specs/2026-07-21-profile-page-design.md` (as amended by the avatar-merge update). Every task below should trace back to a section of that spec.

---

### Task 1: Types

**Files:**
- Modify: `lib/types.ts`

**Interfaces:**
- Produces: `Profile`, `CharacterSlot`, `CharacterAppearance`, `CharacterItem`, `OwnedItem`, `EquippedItems`, `AchievementTier`, `AchievementTrack`, `Achievement`, and a loosened `Player.avatar?: string`. Every later task in this plan consumes these exact names/shapes.

- [ ] **Step 1: Add the new types**

Append to `lib/types.ts` (after the existing `ChatMessage` interface):

```ts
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
```

- [ ] **Step 2: Loosen `Player.avatar`**

Change:
```ts
export interface Player {
  id: string;
  name: string;
  avatar: string;
  points: number;
  isCurrentUser: boolean;
}
```
to:
```ts
export interface Player {
  id: string;
  name: string;
  avatar?: string;
  points: number;
  isCurrentUser: boolean;
}
```

- [ ] **Step 3: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors (nothing references the new types yet; `Player.avatar` becoming optional is backward-compatible with all current writers).

- [ ] **Step 4: Commit**

```bash
git add lib/types.ts
git commit -m "feat: add profile, character, and achievement types"
```

---

### Task 2: Storage

**Files:**
- Modify: `lib/storage.ts`

**Interfaces:**
- Consumes: `Profile`, `CharacterAppearance`, `OwnedItem`, `EquippedItems` from `lib/types.ts` (Task 1).
- Produces: `loadProfile`/`saveProfile`, `loadCharacterAppearance`/`saveCharacterAppearance`, `loadSeenAchievements`/`saveSeenAchievements`, `loadOwnedItems`/`saveOwnedItems`, `loadEquippedItems`/`saveEquippedItems`, plus their `*_KEY`/`*_CHANGED_EVENT` exports — used by Tasks 3, 13, 14.

- [ ] **Step 1: Update the type import**

Change the top import line:
```ts
import { ChatMessage, Completion, Team, TeamMember } from "./types";
```
to:
```ts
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
```

- [ ] **Step 2: Add profile storage**

Append after the `saveChatMessages` function (before the final `export { ... }` block):

```ts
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
```

- [ ] **Step 3: Export the new key/event constants**

Change the final `export { ... }` block to also include:
```ts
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
```
(added inside the existing braces, alongside `COMPLETIONS_KEY`, etc.)

- [ ] **Step 4: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add lib/storage.ts
git commit -m "feat: add storage for profile, character appearance, and items"
```

---

### Task 3: `useProfile` hook

**Files:**
- Create: `hooks/useProfile.ts`

**Interfaces:**
- Consumes: `Profile` (Task 1), `loadProfile`/`saveProfile`/`PROFILE_KEY`/`PROFILE_CHANGED_EVENT` (Task 2).
- Produces: `useProfile(): { profile: Profile; updateProfile: (p: Profile) => void; loaded: boolean }` — consumed by Tasks 4, 5, 17, 24.

- [ ] **Step 1: Create the hook**

```ts
"use client";

import { useCallback, useEffect, useState } from "react";
import { Profile } from "@/lib/types";
import {
  loadProfile,
  saveProfile,
  PROFILE_KEY,
  PROFILE_CHANGED_EVENT,
} from "@/lib/storage";

export function useProfile() {
  const [profile, setProfile] = useState<Profile>({ name: "You" });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // localStorage is unavailable during SSR, so the real value can only be read client-side.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfile(loadProfile());
    setLoaded(true);

    function refresh() {
      setProfile(loadProfile());
    }
    function onStorage(e: StorageEvent) {
      if (e.key === PROFILE_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(PROFILE_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(PROFILE_CHANGED_EVENT, refresh);
    };
  }, []);

  const updateProfile = useCallback((next: Profile) => {
    saveProfile(next);
    setProfile(next);
  }, []);

  return { profile, updateProfile, loaded };
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add hooks/useProfile.ts
git commit -m "feat: add useProfile hook"
```

---

### Task 4: Leaderboard identity — `lib/leaderboard.ts`

**Files:**
- Modify: `lib/leaderboard.ts`
- Modify: `app/leaderboard/page.tsx`
- Create: `lib/leaderboard.test.ts`

**Interfaces:**
- Consumes: `useProfile` (Task 3).
- Produces: `getLeaderboard(yourPoints: number, yourName: string): Player[]` — the new 2-arg signature every caller must use from now on.

- [ ] **Step 1: Write the failing test**

Create `lib/leaderboard.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { getLeaderboard } from "./leaderboard";

describe("getLeaderboard", () => {
  it("includes the current player with the given name and points, no avatar", () => {
    const players = getLeaderboard(50, "Alex");
    const you = players.find((p) => p.isCurrentUser);
    expect(you).toBeDefined();
    expect(you!.name).toBe("Alex");
    expect(you!.points).toBe(50);
    expect(you!.avatar).toBeUndefined();
  });

  it("sorts players by points descending", () => {
    const players = getLeaderboard(1000, "Alex");
    expect(players[0].isCurrentUser).toBe(true);
    expect(players[0].points).toBe(1000);
  });

  it("places the current player among mock players by points", () => {
    // Mock players: Jordan(145), Sam(90), Riley(60), Casey(25)
    const players = getLeaderboard(70, "Alex");
    expect(players.map((p) => p.name)).toEqual(["Jordan", "Sam", "Alex", "Riley", "Casey"]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/leaderboard.test.ts`
Expected: FAIL — `getLeaderboard` currently takes only 1 argument and still sets `avatar: "⭐"`.

- [ ] **Step 3: Update `getLeaderboard`**

Replace the contents of `lib/leaderboard.ts`:
```ts
import { MOCK_PLAYERS } from "./players";
import { Player } from "./types";

const YOU_ID = "you";

export function getLeaderboard(yourPoints: number, yourName: string): Player[] {
  const you: Player = {
    id: YOU_ID,
    name: yourName,
    points: yourPoints,
    isCurrentUser: true,
  };

  return [...MOCK_PLAYERS, you].sort((a, b) => b.points - a.points);
}
```

- [ ] **Step 4: Update the caller**

Replace `app/leaderboard/page.tsx`:
```tsx
"use client";

import LeaderboardList from "@/components/LeaderboardList";
import { getLeaderboard } from "@/lib/leaderboard";
import { usePoints } from "@/hooks/usePoints";
import { useProfile } from "@/hooks/useProfile";

export default function LeaderboardPage() {
  const { totalPoints, loaded } = usePoints();
  const { profile, loaded: profileLoaded } = useProfile();
  const players = getLeaderboard(totalPoints, profile.name);
  const allLoaded = loaded && profileLoaded;

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="font-pixel text-base tracking-wide text-ink">Leaderboard</h1>
        <p className="mt-1 text-sm text-ink-muted">
          See how you stack up against everyone else.
        </p>
      </div>

      {allLoaded ? (
        <LeaderboardList players={players} />
      ) : (
        <div className="h-64 w-full max-w-md animate-pulse rounded-card border-4 border-border bg-surface-raised" />
      )}
    </div>
  );
}
```

Note: `LeaderboardList` still renders `player.avatar` as raw text for now — for the "you" row that's `undefined`, so the avatar slot will render blank. That's expected and temporary: Task 17 replaces it with `CharacterFaceIcon`.

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run lib/leaderboard.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 6: Verify the app still compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add lib/leaderboard.ts app/leaderboard/page.tsx lib/leaderboard.test.ts
git commit -m "feat: leaderboard identity comes from profile name, not a hardcoded avatar"
```

---

### Task 5: Chat identity — `lib/chat.ts`

**Files:**
- Modify: `lib/chat.ts`
- Modify: `lib/chat.test.ts`
- Modify: `app/teams/page.tsx`

**Interfaces:**
- Consumes: `useProfile` (Task 3).
- Produces: `getChatFeed(messages, members, now, yourName: string): ChatFeedEntry[]` — the new 4-arg signature.

- [ ] **Step 1: Update the test to expect the new signature**

In `lib/chat.test.ts`, change the two `getChatFeed(messages, [MEMBER], NOW)` / `getChatFeed(messages, [], NOW)` calls to pass a 4th argument, and update the expected author:

```ts
describe("getChatFeed", () => {
  it("combines real messages and synthetic activity, sorted by time", () => {
    const messages: ChatMessage[] = [
      { id: "chat-1", teamId: "team-otters", text: "hi team", sentAt: "2026-07-20T12:00:00.000Z" },
    ];
    const feed = getChatFeed(messages, [MEMBER], NOW, "Alex");
    expect(feed).toHaveLength(6); // 1 real + 5 synthetic
    expect(feed.find((e) => e.id === "chat-1")).toEqual({
      id: "chat-1",
      author: "Alex",
      text: "hi team",
      sentAt: "2026-07-20T12:00:00.000Z",
      kind: "message",
    });
    const sortedTimes = feed.map((e) => new Date(e.sentAt).getTime());
    expect(sortedTimes).toEqual([...sortedTimes].sort((a, b) => a - b));
  });

  it("returns only real messages when there are no members", () => {
    const messages: ChatMessage[] = [
      { id: "chat-1", teamId: "team-otters", text: "hi team", sentAt: "2026-07-20T12:00:00.000Z" },
    ];
    expect(getChatFeed(messages, [], NOW, "Alex")).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/chat.test.ts`
Expected: FAIL — `getChatFeed` doesn't accept a 4th argument yet, and still hardcodes `author: "You"`.

- [ ] **Step 3: Update `getChatFeed`**

In `lib/chat.ts`, change the `getChatFeed` function to:
```ts
export function getChatFeed(
  messages: ChatMessage[],
  members: TeamMember[],
  now: Date,
  yourName: string
): ChatFeedEntry[] {
  const real: ChatFeedEntry[] = messages.map((m) => ({
    id: m.id,
    author: yourName,
    text: m.text,
    sentAt: m.sentAt,
    kind: "message",
  }));
  const synthetic = members.flatMap((member) => getSyntheticActivity(member, now));
  return [...real, ...synthetic].sort(
    (a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime()
  );
}
```

- [ ] **Step 4: Update the caller in `app/teams/page.tsx`**

Add the import:
```tsx
import { useProfile } from "@/hooks/useProfile";
```

Add the hook call alongside the others:
```tsx
const { profile, loaded: profileLoaded } = useProfile();
```

Update the `loaded` aggregate:
```tsx
const loaded = teamLoaded && pointsLoaded && customTeamsLoaded && membersLoaded && chatLoaded && profileLoaded;
```

Update the `chatFeed` line:
```tsx
const chatFeed = loaded ? getChatFeed(messages, members, now, profile.name) : [];
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run lib/chat.test.ts`
Expected: PASS

- [ ] **Step 6: Verify the app still compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add lib/chat.ts lib/chat.test.ts app/teams/page.tsx
git commit -m "feat: team chat messages are authored with the real profile name"
```

---

### Task 6: `lib/leveling.ts`

**Files:**
- Create: `lib/leveling.ts`
- Create: `lib/leveling.test.ts`

**Interfaces:**
- Produces: `LEVEL_TITLES`, `LevelInfo`, `getLevelInfo(totalPoints: number): LevelInfo` where `LevelInfo = { level: number; title: string; progress: number; pointsToNext: number }` — consumed by Task 20 and Task 24.

- [ ] **Step 1: Write the failing test**

Create `lib/leveling.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { getLevelInfo, LEVEL_TITLES } from "./leveling";

describe("getLevelInfo", () => {
  it("starts at level 1, Novice Wanderer, with zero points", () => {
    expect(getLevelInfo(0)).toEqual({ level: 1, title: "Novice Wanderer", progress: 0, pointsToNext: 100 });
  });

  it("computes level and progress from points within a level", () => {
    expect(getLevelInfo(250)).toEqual({ level: 3, title: "Novice Wanderer", progress: 50, pointsToNext: 50 });
  });

  it("crosses into Restless Explorer at level 5 (400 points)", () => {
    expect(getLevelInfo(400).level).toBe(5);
    expect(getLevelInfo(400).title).toBe("Restless Explorer");
  });

  it("stays Novice Wanderer just below level 5 (399 points)", () => {
    expect(getLevelInfo(399).level).toBe(4);
    expect(getLevelInfo(399).title).toBe("Novice Wanderer");
  });

  it("reaches Seasoned Adventurer at level 10 (900 points)", () => {
    expect(getLevelInfo(900).title).toBe("Seasoned Adventurer");
  });

  it("reaches Quest Master at level 25 and stays there beyond it", () => {
    expect(getLevelInfo(2400).title).toBe("Quest Master");
    expect(getLevelInfo(5000).title).toBe("Quest Master");
  });

  it("has 6 title brackets", () => {
    expect(LEVEL_TITLES).toHaveLength(6);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/leveling.test.ts`
Expected: FAIL — `./leveling` doesn't exist yet.

- [ ] **Step 3: Implement**

Create `lib/leveling.ts`:
```ts
export const LEVEL_TITLES: { minLevel: number; title: string }[] = [
  { minLevel: 25, title: "Quest Master" },
  { minLevel: 20, title: "Legendary Wanderer" },
  { minLevel: 15, title: "Quest Veteran" },
  { minLevel: 10, title: "Seasoned Adventurer" },
  { minLevel: 5, title: "Restless Explorer" },
  { minLevel: 1, title: "Novice Wanderer" },
];

export interface LevelInfo {
  level: number;
  title: string;
  progress: number;
  pointsToNext: number;
}

export function getLevelInfo(totalPoints: number): LevelInfo {
  const level = Math.floor(totalPoints / 100) + 1;
  const title = LEVEL_TITLES.find((t) => level >= t.minLevel)!.title;
  const progress = totalPoints % 100;
  return { level, title, progress, pointsToNext: 100 - progress };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/leveling.test.ts`
Expected: PASS (7 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/leveling.ts lib/leveling.test.ts
git commit -m "feat: add level/title computation"
```

---

### Task 7: `lib/categoryStats.ts`

**Files:**
- Create: `lib/categoryStats.ts`
- Create: `lib/categoryStats.test.ts`

**Interfaces:**
- Consumes: `QUESTS` from `lib/quests.ts` (existing).
- Produces: `getCategoryPoints(completions): Record<QuestCategory, number>`, `getCategoryCompletionCounts(completions): Record<QuestCategory, number>` — consumed by Task 9 (achievements) and Task 24 (radar chart data).

- [ ] **Step 1: Write the failing test**

Create `lib/categoryStats.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { getCategoryPoints, getCategoryCompletionCounts } from "./categoryStats";
import { Completion } from "./types";

const completions: Completion[] = [
  { id: "c1", questId: "travel-1", playerId: "you", completedAt: "2026-07-18T09:00:00.000Z", pointsAwarded: 10, tier: "regular", periodKey: null },
  { id: "c2", questId: "travel-2", playerId: "you", completedAt: "2026-07-19T09:00:00.000Z", pointsAwarded: 15, tier: "daily", periodKey: "2026-07-19" },
  { id: "c3", questId: "social-1", playerId: "you", completedAt: "2026-07-20T09:00:00.000Z", pointsAwarded: 10, tier: "regular", periodKey: null },
  { id: "c4", questId: "nonexistent-quest", playerId: "you", completedAt: "2026-07-20T09:00:00.000Z", pointsAwarded: 999, tier: "regular", periodKey: null },
];

describe("getCategoryPoints", () => {
  it("sums pointsAwarded per category, ignoring unknown quest ids", () => {
    expect(getCategoryPoints(completions)).toEqual({
      travel: 25,
      social: 10,
      creative: 0,
      adventure: 0,
      wellness: 0,
      learning: 0,
    });
  });

  it("returns all-zero for no completions", () => {
    expect(getCategoryPoints([])).toEqual({
      travel: 0,
      social: 0,
      creative: 0,
      adventure: 0,
      wellness: 0,
      learning: 0,
    });
  });
});

describe("getCategoryCompletionCounts", () => {
  it("counts completions per category, ignoring unknown quest ids", () => {
    expect(getCategoryCompletionCounts(completions)).toEqual({
      travel: 2,
      social: 1,
      creative: 0,
      adventure: 0,
      wellness: 0,
      learning: 0,
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/categoryStats.test.ts`
Expected: FAIL — `./categoryStats` doesn't exist yet.

- [ ] **Step 3: Implement**

Create `lib/categoryStats.ts`:
```ts
import { Completion, QuestCategory } from "./types";
import { QUESTS } from "./quests";

const CATEGORY_BY_QUEST_ID = new Map<string, QuestCategory>(QUESTS.map((q) => [q.id, q.category]));

function emptyCategoryRecord(): Record<QuestCategory, number> {
  return { travel: 0, social: 0, creative: 0, adventure: 0, wellness: 0, learning: 0 };
}

export function getCategoryPoints(completions: Completion[]): Record<QuestCategory, number> {
  const totals = emptyCategoryRecord();
  for (const c of completions) {
    const category = CATEGORY_BY_QUEST_ID.get(c.questId);
    if (category) totals[category] += c.pointsAwarded;
  }
  return totals;
}

export function getCategoryCompletionCounts(completions: Completion[]): Record<QuestCategory, number> {
  const counts = emptyCategoryRecord();
  for (const c of completions) {
    const category = CATEGORY_BY_QUEST_ID.get(c.questId);
    if (category) counts[category] += 1;
  }
  return counts;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/categoryStats.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/categoryStats.ts lib/categoryStats.test.ts
git commit -m "feat: add per-category points and completion counts"
```

---

### Task 8: `lib/heatmap.ts`

**Files:**
- Create: `lib/heatmap.ts`
- Create: `lib/heatmap.test.ts`

**Interfaces:**
- Consumes: `getDateKey` from `lib/quests.ts` (existing).
- Produces: `HeatmapDay { date: string; count: number }`, `getHeatmapWeeks(completions, now: Date): HeatmapDay[][]` (12 arrays of 7) — consumed by Task 21 and Task 24.

- [ ] **Step 1: Write the failing test**

Create `lib/heatmap.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { getHeatmapWeeks } from "./heatmap";
import { getDateKey } from "./quests";
import { Completion } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

function completion(id: string, completedAt: string): Completion {
  return { id, questId: "travel-1", playerId: "you", completedAt, pointsAwarded: 10, tier: "regular", periodKey: null };
}

describe("getHeatmapWeeks", () => {
  const now = new Date(2026, 6, 20, 12, 0, 0);

  it("returns 12 weeks of 7 days each", () => {
    const weeks = getHeatmapWeeks([], now);
    expect(weeks).toHaveLength(12);
    weeks.forEach((week) => expect(week).toHaveLength(7));
  });

  it("places today as the last day of the last week", () => {
    const weeks = getHeatmapWeeks([completion("c1", new Date(2026, 6, 20, 9, 0, 0).toISOString())], now);
    const lastDay = weeks[11][6];
    expect(lastDay.date).toBe(getDateKey(now));
    expect(lastDay.count).toBe(1);
  });

  it("counts multiple completions on the same day", () => {
    const completions = [
      completion("c1", new Date(2026, 6, 19, 9, 0, 0).toISOString()),
      completion("c2", new Date(2026, 6, 19, 15, 0, 0).toISOString()),
    ];
    const weeks = getHeatmapWeeks(completions, now);
    const yesterday = weeks[11][5];
    expect(yesterday.date).toBe(getDateKey(new Date(now.getTime() - DAY_MS)));
    expect(yesterday.count).toBe(2);
  });

  it("the first day of the grid is 83 days before now", () => {
    const weeks = getHeatmapWeeks([], now);
    expect(weeks[0][0].date).toBe(getDateKey(new Date(now.getTime() - 83 * DAY_MS)));
  });

  it("excludes completions older than the 84-day window", () => {
    const completions = [completion("old", new Date(2025, 0, 1, 9, 0, 0).toISOString())];
    const weeks = getHeatmapWeeks(completions, now);
    const total = weeks.flat().reduce((sum, d) => sum + d.count, 0);
    expect(total).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/heatmap.test.ts`
Expected: FAIL — `./heatmap` doesn't exist yet.

- [ ] **Step 3: Implement**

Create `lib/heatmap.ts`:
```ts
import { Completion } from "./types";
import { getDateKey } from "./quests";

const HEATMAP_DAYS = 84; // 12 weeks x 7 days
const DAY_MS = 24 * 60 * 60 * 1000;

export interface HeatmapDay {
  date: string;
  count: number;
}

export function getHeatmapWeeks(completions: Completion[], now: Date): HeatmapDay[][] {
  const countByDate = new Map<string, number>();
  for (const c of completions) {
    const key = getDateKey(new Date(c.completedAt));
    countByDate.set(key, (countByDate.get(key) ?? 0) + 1);
  }

  const days: HeatmapDay[] = [];
  for (let i = HEATMAP_DAYS - 1; i >= 0; i--) {
    const date = new Date(now.getTime() - i * DAY_MS);
    const key = getDateKey(date);
    days.push({ date: key, count: countByDate.get(key) ?? 0 });
  }

  const weeks: HeatmapDay[][] = [];
  for (let w = 0; w < HEATMAP_DAYS / 7; w++) {
    weeks.push(days.slice(w * 7, w * 7 + 7));
  }
  return weeks;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/heatmap.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/heatmap.ts lib/heatmap.test.ts
git commit -m "feat: add 12-week completion heatmap grid"
```

---

### Task 9: `lib/achievements.ts`

**Files:**
- Create: `lib/achievements.ts`
- Create: `lib/achievements.test.ts`

**Interfaces:**
- Consumes: `Achievement`, `AchievementTier` (Task 1); `getCategoryCompletionCounts` (Task 7); `getDateKey` unused here (streak math is self-contained).
- Produces: `ACHIEVEMENTS: Achievement[]` (30 entries), `getLongestStreak(completions): number`, `computeEarnedAchievements(completions, totalPoints): Achievement[]` — consumed by Task 11 (cross-check test), Task 14 (`useAchievements`), Task 21, Task 24.

- [ ] **Step 1: Write the failing test**

Create `lib/achievements.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS, computeEarnedAchievements, getLongestStreak } from "./achievements";
import { Completion, QuestTier } from "./types";

function completion(id: string, completedAt: string, overrides: Partial<Completion> = {}): Completion {
  return {
    id,
    questId: "travel-1",
    playerId: "you",
    completedAt,
    pointsAwarded: 10,
    tier: "regular",
    periodKey: null,
    ...overrides,
  };
}

describe("ACHIEVEMENTS catalog", () => {
  it("has 30 entries: 3 points + 3 completions + 3 streak + 3 firsts + 18 category (6x3)", () => {
    expect(ACHIEVEMENTS).toHaveLength(30);
  });

  it("has a unique id for every achievement", () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("getLongestStreak", () => {
  it("returns 0 for no completions", () => {
    expect(getLongestStreak([])).toBe(0);
  });

  it("returns 1 for a single completion", () => {
    expect(getLongestStreak([completion("c1", new Date(2026, 6, 20, 9).toISOString())])).toBe(1);
  });

  it("counts consecutive days", () => {
    const completions = [
      completion("c1", new Date(2026, 6, 18, 9).toISOString()),
      completion("c2", new Date(2026, 6, 19, 9).toISOString()),
      completion("c3", new Date(2026, 6, 20, 9).toISOString()),
    ];
    expect(getLongestStreak(completions)).toBe(3);
  });

  it("resets after a gap", () => {
    const completions = [
      completion("c1", new Date(2026, 6, 18, 9).toISOString()),
      completion("c2", new Date(2026, 6, 19, 9).toISOString()),
      completion("c3", new Date(2026, 6, 21, 9).toISOString()),
    ];
    expect(getLongestStreak(completions)).toBe(2);
  });

  it("dedupes multiple completions on the same day", () => {
    const completions = [
      completion("c1", new Date(2026, 6, 20, 9).toISOString()),
      completion("c2", new Date(2026, 6, 20, 15).toISOString()),
    ];
    expect(getLongestStreak(completions)).toBe(1);
  });
});

describe("computeEarnedAchievements", () => {
  it("earns points-1 only, at 150 points with no completions", () => {
    expect(computeEarnedAchievements([], 150).map((a) => a.id)).toEqual(["points-1"]);
  });

  it("earns completions-1 plus category-travel tiers 1 and 2, at 10 same-day travel completions", () => {
    const completions = Array.from({ length: 10 }, (_, i) =>
      completion(`c${i}`, new Date(2026, 6, 20, 9 + i).toISOString())
    );
    expect(computeEarnedAchievements(completions, 0).map((a) => a.id)).toEqual([
      "completions-1",
      "category-travel-1",
      "category-travel-2",
    ]);
  });

  it("earns streak-1 for 3 consecutive days across different categories", () => {
    const completions = [
      completion("c1", new Date(2026, 6, 18, 9).toISOString(), { questId: "travel-1" }),
      completion("c2", new Date(2026, 6, 19, 9).toISOString(), { questId: "social-1" }),
      completion("c3", new Date(2026, 6, 20, 9).toISOString(), { questId: "creative-1" }),
    ];
    expect(computeEarnedAchievements(completions, 0).map((a) => a.id)).toEqual(["streak-1"]);
  });

  it("earns first-daily only when a daily-tier completion exists", () => {
    const completions = [completion("c1", new Date(2026, 6, 20, 9).toISOString(), { tier: "daily" as QuestTier })];
    expect(computeEarnedAchievements(completions, 0).map((a) => a.id)).toEqual(["first-daily"]);
  });

  it("earns first-weekly only when a weekly-tier completion exists", () => {
    const completions = [completion("c1", new Date(2026, 6, 20, 9).toISOString(), { tier: "weekly" as QuestTier })];
    expect(computeEarnedAchievements(completions, 0).map((a) => a.id)).toEqual(["first-weekly"]);
  });

  it("earns first-team only when a team-tier completion exists", () => {
    const completions = [completion("c1", new Date(2026, 6, 20, 9).toISOString(), { tier: "team" as QuestTier })];
    expect(computeEarnedAchievements(completions, 0).map((a) => a.id)).toEqual(["first-team"]);
  });

  it("earns nothing for zero points and zero completions", () => {
    expect(computeEarnedAchievements([], 0)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/achievements.test.ts`
Expected: FAIL — `./achievements` doesn't exist yet.

- [ ] **Step 3: Implement**

Create `lib/achievements.ts`:
```ts
import { Achievement, Completion, QuestCategory } from "./types";
import { getCategoryCompletionCounts } from "./categoryStats";

const DAY_MS = 24 * 60 * 60 * 1000;

const CATEGORIES: QuestCategory[] = ["travel", "social", "creative", "adventure", "wellness", "learning"];
const CATEGORY_LABEL: Record<QuestCategory, string> = {
  travel: "Travel",
  social: "Social",
  creative: "Creative",
  adventure: "Adventure",
  wellness: "Wellness",
  learning: "Learning",
};

const POINTS_THRESHOLDS: readonly number[] = [100, 500, 1500];
const COMPLETIONS_THRESHOLDS: readonly number[] = [10, 50, 150];
const CATEGORY_THRESHOLDS: readonly number[] = [3, 8, 15];
const STREAK_THRESHOLDS: readonly number[] = [3, 7, 30];

export const ACHIEVEMENTS: Achievement[] = [
  { id: "points-1", track: "points", tier: 1, label: "First Steps", description: "Earn 100 total points." },
  { id: "points-2", track: "points", tier: 2, label: "Building Momentum", description: "Earn 500 total points." },
  { id: "points-3", track: "points", tier: 3, label: "Point Hoarder", description: "Earn 1500 total points.", grantsItemId: "item-hat-points" },

  { id: "completions-1", track: "completions", tier: 1, label: "Getting Started", description: "Complete 10 quests." },
  { id: "completions-2", track: "completions", tier: 2, label: "Quest Regular", description: "Complete 50 quests." },
  { id: "completions-3", track: "completions", tier: 3, label: "Quest Machine", description: "Complete 150 quests.", grantsItemId: "item-accessory-completions" },

  { id: "streak-1", track: "streak", tier: 1, label: "On a Roll", description: "Complete a quest 3 days in a row." },
  { id: "streak-2", track: "streak", tier: 2, label: "Consistent", description: "Complete a quest 7 days in a row." },
  { id: "streak-3", track: "streak", tier: 3, label: "Unstoppable", description: "Complete a quest 30 days in a row.", grantsItemId: "item-hat-streak" },

  { id: "first-daily", track: "first", label: "Daily Debut", description: "Complete your first daily exclusive quest.", grantsItemId: "item-outfit-first-daily" },
  { id: "first-weekly", track: "first", label: "Weekly Winner", description: "Complete your first weekly exclusive quest.", grantsItemId: "item-hat-first-weekly" },
  { id: "first-team", track: "first", label: "Team Player", description: "Complete your first team quest.", grantsItemId: "item-accessory-first-team" },

  ...CATEGORIES.flatMap((category): Achievement[] => [
    {
      id: `category-${category}-1`,
      track: "category",
      tier: 1,
      label: `${CATEGORY_LABEL[category]} Novice`,
      description: `Complete 3 ${category} quests.`,
    },
    {
      id: `category-${category}-2`,
      track: "category",
      tier: 2,
      label: `${CATEGORY_LABEL[category]} Adept`,
      description: `Complete 8 ${category} quests.`,
    },
    {
      id: `category-${category}-3`,
      track: "category",
      tier: 3,
      label: `${CATEGORY_LABEL[category]} Master`,
      description: `Complete 15 ${category} quests.`,
      grantsItemId: `item-outfit-${category}`,
    },
  ]),
];

export function getLongestStreak(completions: Completion[]): number {
  const dayKeys = new Set(
    completions.map((c) => {
      const d = new Date(c.completedAt);
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    })
  );
  const dayNumbers = Array.from(dayKeys)
    .map((key) => {
      const [y, m, d] = key.split("-").map(Number);
      return Math.round(new Date(y, m, d).getTime() / DAY_MS);
    })
    .sort((a, b) => a - b);

  if (dayNumbers.length === 0) return 0;

  let longest = 1;
  let current = 1;
  for (let i = 1; i < dayNumbers.length; i++) {
    current = dayNumbers[i] === dayNumbers[i - 1] + 1 ? current + 1 : 1;
    longest = Math.max(longest, current);
  }
  return longest;
}

function hasTier(value: number, thresholds: readonly number[], tier: number): boolean {
  return value >= thresholds[tier - 1];
}

export function computeEarnedAchievements(completions: Completion[], totalPoints: number): Achievement[] {
  const categoryCounts = getCategoryCompletionCounts(completions);
  const longestStreak = getLongestStreak(completions);

  return ACHIEVEMENTS.filter((a) => {
    if (a.track === "points") return hasTier(totalPoints, POINTS_THRESHOLDS, a.tier!);
    if (a.track === "completions") return hasTier(completions.length, COMPLETIONS_THRESHOLDS, a.tier!);
    if (a.track === "streak") return hasTier(longestStreak, STREAK_THRESHOLDS, a.tier!);
    if (a.track === "category") {
      const category = a.id.split("-")[1] as QuestCategory;
      return hasTier(categoryCounts[category], CATEGORY_THRESHOLDS, a.tier!);
    }
    if (a.track === "first") {
      if (a.id === "first-daily") return completions.some((c) => c.tier === "daily");
      if (a.id === "first-weekly") return completions.some((c) => c.tier === "weekly");
      if (a.id === "first-team") return completions.some((c) => c.tier === "team");
    }
    return false;
  });
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/achievements.test.ts`
Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add lib/achievements.ts lib/achievements.test.ts
git commit -m "feat: add achievement catalog and earned-achievement computation"
```

---

### Task 10: `lib/characterAppearance.ts`

**Files:**
- Create: `lib/characterAppearance.ts`
- Create: `lib/characterAppearance.test.ts`

**Interfaces:**
- Produces: `SKIN_TONES: string[]`, `HAIR_COLORS: string[]`, `DEFAULT_APPEARANCE: CharacterAppearance` — consumed by Task 19 (`IdentityPanel`).

- [ ] **Step 1: Write the failing test**

Create `lib/characterAppearance.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { SKIN_TONES, HAIR_COLORS, DEFAULT_APPEARANCE } from "./characterAppearance";

describe("characterAppearance constants", () => {
  it("has at least 4 skin tones and 4 hair colors", () => {
    expect(SKIN_TONES.length).toBeGreaterThanOrEqual(4);
    expect(HAIR_COLORS.length).toBeGreaterThanOrEqual(4);
  });

  it("defaults to a valid skin tone and hair color", () => {
    expect(SKIN_TONES).toContain(DEFAULT_APPEARANCE.skinTone);
    expect(HAIR_COLORS).toContain(DEFAULT_APPEARANCE.hairColor);
  });

  it("has no duplicate swatches", () => {
    expect(new Set(SKIN_TONES).size).toBe(SKIN_TONES.length);
    expect(new Set(HAIR_COLORS).size).toBe(HAIR_COLORS.length);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/characterAppearance.test.ts`
Expected: FAIL — `./characterAppearance` doesn't exist yet.

- [ ] **Step 3: Implement**

Create `lib/characterAppearance.ts`:
```ts
import { CharacterAppearance } from "./types";

export const SKIN_TONES: string[] = ["#8d5524", "#c68642", "#e0ac69", "#f1c27d", "#ffdbac"];
export const HAIR_COLORS: string[] = ["#090806", "#2c222b", "#71491e", "#b55239", "#dcd0ba"];

export const DEFAULT_APPEARANCE: CharacterAppearance = {
  skinTone: SKIN_TONES[2],
  hairColor: HAIR_COLORS[1],
};
```

Note: these values (`"#e0ac69"`, `"#2c222b"`) match the hardcoded fallback already written into `lib/storage.ts` in Task 2 — both represent the same default look, defined independently to keep `storage.ts` self-contained (it never imports defaults from elsewhere, matching its existing `"You"` / `"dark"` fallback pattern).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/characterAppearance.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/characterAppearance.ts lib/characterAppearance.test.ts
git commit -m "feat: add skin tone and hair color swatch catalog"
```

---

### Task 11: `lib/characterItems.ts`

**Files:**
- Create: `lib/characterItems.ts`
- Create: `lib/characterItems.test.ts`

**Interfaces:**
- Consumes: `CharacterItem` (Task 1), `ACHIEVEMENTS` (Task 9, for the cross-check test only).
- Produces: `CHARACTER_ITEMS: CharacterItem[]` (18 entries), `CHARACTER_ITEM_COLOR_VAR: Record<CharacterItem["color"], string>`, `getCharacterItem(id): CharacterItem | undefined` — consumed by Tasks 12, 13, 15, 16, 22, 24.

- [ ] **Step 1: Write the failing test**

Create `lib/characterItems.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { CHARACTER_ITEMS, CHARACTER_ITEM_COLOR_VAR, getCharacterItem } from "./characterItems";
import { ACHIEVEMENTS } from "./achievements";

describe("CHARACTER_ITEMS", () => {
  it("has a unique id for every item", () => {
    const ids = CHARACTER_ITEMS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every achievement-sourced item a zero cost", () => {
    CHARACTER_ITEMS.filter((i) => i.unlockSource === "achievement").forEach((i) => {
      expect(i.cost).toBe(0);
    });
  });

  it("gives every shop item a positive cost", () => {
    CHARACTER_ITEMS.filter((i) => i.unlockSource === "shop").forEach((i) => {
      expect(i.cost).toBeGreaterThan(0);
    });
  });

  it("has a color-var mapping for every item's color", () => {
    CHARACTER_ITEMS.forEach((i) => {
      expect(CHARACTER_ITEM_COLOR_VAR[i.color]).toBeDefined();
    });
  });
});

describe("getCharacterItem", () => {
  it("finds an item by id", () => {
    expect(getCharacterItem("item-hat-points")?.label).toBe("Golden Crown");
  });

  it("returns undefined for an unknown id", () => {
    expect(getCharacterItem("nonexistent")).toBeUndefined();
  });
});

describe("achievement grantsItemId integrity", () => {
  it("every grantsItemId on an achievement resolves to a real CHARACTER_ITEMS entry", () => {
    const granting = ACHIEVEMENTS.filter((a) => a.grantsItemId);
    expect(granting.length).toBeGreaterThan(0);
    granting.forEach((a) => {
      expect(getCharacterItem(a.grantsItemId!)).toBeDefined();
    });
  });

  it("every achievement-sourced CHARACTER_ITEMS entry is granted by exactly one achievement", () => {
    const achievementItemIds = CHARACTER_ITEMS.filter((i) => i.unlockSource === "achievement")
      .map((i) => i.id)
      .sort();
    const grantedIds = ACHIEVEMENTS.filter((a) => a.grantsItemId)
      .map((a) => a.grantsItemId)
      .sort();
    expect(grantedIds).toEqual(achievementItemIds);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/characterItems.test.ts`
Expected: FAIL — `./characterItems` doesn't exist yet.

- [ ] **Step 3: Implement**

Create `lib/characterItems.ts`:
```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/characterItems.test.ts`
Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add lib/characterItems.ts lib/characterItems.test.ts
git commit -m "feat: add character item catalog with achievement/shop cross-check"
```

---

### Task 12: `lib/wallet.ts`

**Files:**
- Create: `lib/wallet.ts`
- Create: `lib/wallet.test.ts`

**Interfaces:**
- Consumes: `getCharacterItem` (Task 11).
- Produces: `getSpendableBalance(totalPoints, ownedItems): number` — consumed by Task 24.

- [ ] **Step 1: Write the failing test**

Create `lib/wallet.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { getSpendableBalance } from "./wallet";
import { OwnedItem } from "./types";

describe("getSpendableBalance", () => {
  it("equals totalPoints when nothing is owned", () => {
    expect(getSpendableBalance(200, [])).toBe(200);
  });

  it("is unaffected by achievement-granted items", () => {
    const owned: OwnedItem[] = [{ itemId: "item-hat-points", source: "achievement", unlockedAt: "2026-07-20T00:00:00.000Z" }];
    expect(getSpendableBalance(200, owned)).toBe(200);
  });

  it("subtracts the cost of shop-purchased items", () => {
    const owned: OwnedItem[] = [
      { itemId: "item-hat-shop-1", source: "shop", unlockedAt: "2026-07-20T00:00:00.000Z" }, // cost 40
      { itemId: "item-outfit-shop-2", source: "shop", unlockedAt: "2026-07-20T00:00:00.000Z" }, // cost 90
    ];
    expect(getSpendableBalance(200, owned)).toBe(70);
  });

  it("treats an unknown itemId's cost as 0", () => {
    const owned: OwnedItem[] = [{ itemId: "nonexistent", source: "shop", unlockedAt: "2026-07-20T00:00:00.000Z" }];
    expect(getSpendableBalance(200, owned)).toBe(200);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/wallet.test.ts`
Expected: FAIL — `./wallet` doesn't exist yet.

- [ ] **Step 3: Implement**

Create `lib/wallet.ts`:
```ts
import { OwnedItem } from "./types";
import { getCharacterItem } from "./characterItems";

export function getSpendableBalance(totalPoints: number, ownedItems: OwnedItem[]): number {
  const spent = ownedItems
    .filter((owned) => owned.source === "shop")
    .reduce((sum, owned) => sum + (getCharacterItem(owned.itemId)?.cost ?? 0), 0);
  return totalPoints - spent;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/wallet.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/wallet.ts lib/wallet.test.ts
git commit -m "feat: add spendable balance calculation"
```

---

### Task 13: `useCharacter` hook

**Files:**
- Create: `hooks/useCharacter.ts`

**Interfaces:**
- Consumes: `CharacterAppearance`, `CharacterSlot`, `EquippedItems`, `OwnedItem` (Task 1); all `loadCharacterAppearance`/`saveCharacterAppearance`/`loadOwnedItems`/`saveOwnedItems`/`loadEquippedItems`/`saveEquippedItems` + their key/event constants (Task 2); `getCharacterItem` (Task 11).
- Produces: `useCharacter(): { appearance, ownedItems, equippedItems, updateAppearance(a), grantItem(itemId), purchaseItem(itemId), equipItem(slot, itemId|null), loaded }` — consumed by Tasks 17, 19, 22, 24.

- [ ] **Step 1: Create the hook**

```ts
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

  return { appearance, ownedItems, equippedItems, updateAppearance, grantItem, purchaseItem, equipItem, loaded };
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add hooks/useCharacter.ts
git commit -m "feat: add useCharacter hook for appearance and item ownership"
```

---

### Task 14: `useAchievements` hook

**Files:**
- Create: `hooks/useAchievements.ts`

**Interfaces:**
- Consumes: `computeEarnedAchievements` (Task 9); `loadSeenAchievements`/`saveSeenAchievements`/`SEEN_ACHIEVEMENTS_KEY`/`SEEN_ACHIEVEMENTS_CHANGED_EVENT` (Task 2).
- Produces: `useAchievements(completions, totalPoints): { earned: Achievement[]; newlyEarned: Achievement[]; markSeen(ids: string[]): void; loaded: boolean }` — consumed by Task 24.

- [ ] **Step 1: Create the hook**

```ts
"use client";

import { useCallback, useEffect, useState } from "react";
import { computeEarnedAchievements } from "@/lib/achievements";
import { Achievement, Completion } from "@/lib/types";
import {
  loadSeenAchievements,
  saveSeenAchievements,
  SEEN_ACHIEVEMENTS_KEY,
  SEEN_ACHIEVEMENTS_CHANGED_EVENT,
} from "@/lib/storage";

export function useAchievements(completions: Completion[], totalPoints: number) {
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // localStorage is unavailable during SSR, so the real value can only be read client-side.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSeenIds(loadSeenAchievements());
    setLoaded(true);

    function refresh() {
      setSeenIds(loadSeenAchievements());
    }
    function onStorage(e: StorageEvent) {
      if (e.key === SEEN_ACHIEVEMENTS_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(SEEN_ACHIEVEMENTS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(SEEN_ACHIEVEMENTS_CHANGED_EVENT, refresh);
    };
  }, []);

  const earned: Achievement[] = computeEarnedAchievements(completions, totalPoints);
  const newlyEarned: Achievement[] = loaded ? earned.filter((a) => !seenIds.includes(a.id)) : [];

  const markSeen = useCallback(
    (ids: string[]) => {
      const next = Array.from(new Set([...seenIds, ...ids]));
      saveSeenAchievements(next);
      setSeenIds(next);
    },
    [seenIds]
  );

  return { earned, newlyEarned, markSeen, loaded };
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add hooks/useAchievements.ts
git commit -m "feat: add useAchievements hook with seen-achievement tracking"
```

---

### Task 15: `components/CharacterPreview.tsx`

**Files:**
- Create: `components/CharacterPreview.tsx`

**Interfaces:**
- Consumes: `CharacterAppearance`, `EquippedItems` (Task 1); `getCharacterItem`, `CHARACTER_ITEM_COLOR_VAR` (Task 11).
- Produces: `<CharacterPreview appearance equippedItems />` — the full-body render, consumed by Task 19 and Task 24.

- [ ] **Step 1: Implement**

```tsx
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
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/CharacterPreview.tsx
git commit -m "feat: add full-body character preview component"
```

---

### Task 16: `components/CharacterFaceIcon.tsx`

**Files:**
- Create: `components/CharacterFaceIcon.tsx`

**Interfaces:**
- Consumes: `CharacterAppearance` (Task 1); `getCharacterItem`, `CHARACTER_ITEM_COLOR_VAR` (Task 11).
- Produces: `<CharacterFaceIcon appearance hatItemId />` — the compact head-only render, consumed by Task 17.

- [ ] **Step 1: Implement**

```tsx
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
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/CharacterFaceIcon.tsx
git commit -m "feat: add compact character face icon component"
```

---

### Task 17: Wire the face icon into the leaderboard

**Files:**
- Modify: `components/LeaderboardList.tsx`
- Modify: `app/leaderboard/page.tsx`

**Interfaces:**
- Consumes: `CharacterFaceIcon` (Task 16); `useCharacter` (Task 13).

- [ ] **Step 1: Update `LeaderboardList`**

Replace `components/LeaderboardList.tsx`:
```tsx
import { Player, CharacterAppearance } from "@/lib/types";
import CharacterFaceIcon from "./CharacterFaceIcon";

interface LeaderboardListProps {
  players: Player[];
  yourAppearance: CharacterAppearance;
  yourHatItemId: string | null;
}

export default function LeaderboardList({ players, yourAppearance, yourHatItemId }: LeaderboardListProps) {
  return (
    <ol className="w-full max-w-md divide-y-2 divide-border overflow-hidden rounded-card border-4 border-border bg-surface-raised">
      {players.map((player, index) => (
        <li
          key={player.id}
          style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
          className={`flex animate-[row-in_280ms_cubic-bezier(0.16,1,0.3,1)_both] items-center gap-3 px-4 py-3 ${
            player.isCurrentUser ? "bg-accent-wash" : ""
          }`}
        >
          <span
            className={`w-6 font-mono text-sm tabular-nums ${
              index === 0 ? "font-bold text-accent" : "font-semibold text-ink-muted"
            }`}
          >
            {index + 1}
          </span>
          {player.isCurrentUser ? (
            <CharacterFaceIcon appearance={yourAppearance} hatItemId={yourHatItemId} />
          ) : (
            <span className="text-xl">{player.avatar}</span>
          )}
          <span className="flex-1 text-sm font-semibold text-ink">{player.name}</span>
          <span className="font-mono text-sm font-bold tabular-nums text-accent">
            {player.points} pts
          </span>
        </li>
      ))}
    </ol>
  );
}
```

- [ ] **Step 2: Update `app/leaderboard/page.tsx`**

Replace it with:
```tsx
"use client";

import LeaderboardList from "@/components/LeaderboardList";
import { getLeaderboard } from "@/lib/leaderboard";
import { usePoints } from "@/hooks/usePoints";
import { useProfile } from "@/hooks/useProfile";
import { useCharacter } from "@/hooks/useCharacter";

export default function LeaderboardPage() {
  const { totalPoints, loaded } = usePoints();
  const { profile, loaded: profileLoaded } = useProfile();
  const { appearance, equippedItems, loaded: characterLoaded } = useCharacter();
  const players = getLeaderboard(totalPoints, profile.name);
  const allLoaded = loaded && profileLoaded && characterLoaded;

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="font-pixel text-base tracking-wide text-ink">Leaderboard</h1>
        <p className="mt-1 text-sm text-ink-muted">
          See how you stack up against everyone else.
        </p>
      </div>

      {allLoaded ? (
        <LeaderboardList players={players} yourAppearance={appearance} yourHatItemId={equippedItems.hat} />
      ) : (
        <div className="h-64 w-full max-w-md animate-pulse rounded-card border-4 border-border bg-surface-raised" />
      )}
    </div>
  );
}
```

- [ ] **Step 3: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manual check**

Run: `npm run dev`, open `/leaderboard`. Confirm your row shows a small blocky face (default skin/hair, no hat) instead of a blank space, and other rows still show their emoji.

- [ ] **Step 5: Commit**

```bash
git add components/LeaderboardList.tsx app/leaderboard/page.tsx
git commit -m "feat: render the character face icon for your leaderboard row"
```

---

### Task 18: `components/RadarChart.tsx`

**Files:**
- Create: `components/RadarChart.tsx`

**Interfaces:**
- Consumes: `QuestCategory` (existing, `lib/types.ts`).
- Produces: `<RadarChart points={Record<QuestCategory, number>} />` — consumed by Task 24.

- [ ] **Step 1: Implement**

```tsx
import { QuestCategory } from "@/lib/types";

const AXES: { category: QuestCategory; label: string }[] = [
  { category: "travel", label: "Travel" },
  { category: "social", label: "Social" },
  { category: "creative", label: "Creative" },
  { category: "adventure", label: "Adventure" },
  { category: "wellness", label: "Wellness" },
  { category: "learning", label: "Learning" },
];

const CENTER = 100;
const OUTER_RADIUS = 80;

function pointOnAxis(index: number, radius: number): { x: number; y: number } {
  const angle = (Math.PI / 3) * index - Math.PI / 2;
  return { x: CENTER + radius * Math.cos(angle), y: CENTER + radius * Math.sin(angle) };
}

interface RadarChartProps {
  points: Record<QuestCategory, number>;
}

export default function RadarChart({ points }: RadarChartProps) {
  const maxValue = Math.max(50, ...AXES.map((a) => points[a.category]));

  const dataPolygon = AXES.map((axis, i) => {
    const radius = (points[axis.category] / maxValue) * OUTER_RADIUS;
    const { x, y } = pointOnAxis(i, radius);
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg viewBox="0 0 200 200" className="h-56 w-56">
      {[0.25, 0.5, 0.75, 1].map((scale) => (
        <polygon
          key={scale}
          points={AXES.map((_, i) => {
            const { x, y } = pointOnAxis(i, OUTER_RADIUS * scale);
            return `${x},${y}`;
          }).join(" ")}
          fill="none"
          stroke="var(--border)"
          strokeWidth={1}
          opacity={0.3}
        />
      ))}
      {AXES.map((axis, i) => {
        const edge = pointOnAxis(i, OUTER_RADIUS);
        const label = pointOnAxis(i, OUTER_RADIUS + 14);
        return (
          <g key={axis.category}>
            <line x1={CENTER} y1={CENTER} x2={edge.x} y2={edge.y} stroke="var(--border)" strokeWidth={1} opacity={0.3} />
            <text
              x={label.x}
              y={label.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-ink-muted text-[9px] font-semibold uppercase"
            >
              {axis.label}
            </text>
          </g>
        );
      })}
      <polygon points={dataPolygon} fill="var(--accent-wash)" stroke="var(--accent-500)" strokeWidth={2} />
    </svg>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/RadarChart.tsx
git commit -m "feat: add category radar chart component"
```

---

### Task 19: `components/IdentityPanel.tsx`

**Files:**
- Create: `components/IdentityPanel.tsx`

**Interfaces:**
- Consumes: `Profile`, `CharacterAppearance`, `EquippedItems` (Task 1); `SKIN_TONES`, `HAIR_COLORS` (Task 10); `CharacterPreview` (Task 15).
- Produces: `<IdentityPanel profile onUpdateProfile appearance onUpdateAppearance equippedItems />` — consumed by Task 24.

- [ ] **Step 1: Implement**

```tsx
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
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/IdentityPanel.tsx
git commit -m "feat: add identity panel with name and appearance editors"
```

---

### Task 20: `components/StatsPanel.tsx`

**Files:**
- Create: `components/StatsPanel.tsx`

**Interfaces:**
- Consumes: `Player`, `Team` (existing types); `LevelInfo` (Task 6).
- Produces: `<StatsPanel players team levelInfo />` — consumed by Task 24.

- [ ] **Step 1: Implement**

```tsx
import Link from "next/link";
import { Player, Team } from "@/lib/types";
import { LevelInfo } from "@/lib/leveling";

interface StatsPanelProps {
  players: Player[];
  team: Team | undefined;
  levelInfo: LevelInfo;
}

export default function StatsPanel({ players, team, levelInfo }: StatsPanelProps) {
  const rank = players.findIndex((p) => p.isCurrentUser) + 1;
  const you = players.find((p) => p.isCurrentUser)!;
  const above = rank > 1 ? players[rank - 2] : null;
  const distance = above ? above.points - you.points : 0;

  return (
    <div className="grid w-full max-w-md grid-cols-2 gap-3">
      <div className="border-4 border-border bg-surface-raised p-4 text-center">
        <p className="text-xs font-semibold uppercase text-ink-muted">Rank</p>
        <p className="font-pixel text-sm text-accent">
          #{rank} of {players.length}
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          {above ? `${distance} pts to #${rank - 1}` : "You're #1!"}
        </p>
      </div>

      <Link
        href="/teams"
        className="border-4 border-border bg-surface-raised p-4 text-center transition-colors duration-150 hover:bg-accent-wash"
      >
        <p className="text-xs font-semibold uppercase text-ink-muted">Team</p>
        <p className="font-pixel text-sm text-ink">{team ? `${team.emoji} ${team.name}` : "No team"}</p>
      </Link>

      <div className="col-span-2 border-4 border-border bg-surface-raised p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase text-ink-muted">
            Level {levelInfo.level} · {levelInfo.title}
          </p>
          <p className="text-xs font-semibold text-ink-muted">{levelInfo.progress}/100</p>
        </div>
        <div className="mt-2 h-3 w-full border-2 border-border bg-surface">
          <div className="h-full bg-accent" style={{ width: `${levelInfo.progress}%` }} />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/StatsPanel.tsx
git commit -m "feat: add stats panel (rank, team, level)"
```

---

### Task 21: `components/AchievementsSection.tsx`

**Files:**
- Create: `components/AchievementsSection.tsx`

**Interfaces:**
- Consumes: `Achievement` (Task 1); `HeatmapDay` (Task 8).
- Produces: `<AchievementsSection earned heatmapWeeks justUnlockedIds />` — consumed by Task 24.

Two distinct animations are in play here, and they must not be confused: tier-3 badges get a **permanent**, always-on `glow-pulse-accent` loop (their tier-weight styling, forever); separately, whichever achievements were unseen at the moment this component first mounted get a **one-time** `screen-shake-big` celebration (any tier, including firsts). The one-time celebration is captured via lazy `useState` initialization — reading `justUnlockedIds` only on first mount — so it survives the parent's `markSeen` call clearing that prop a moment later without needing a timer or extra effect.

- [ ] **Step 1: Implement**

```tsx
"use client";

import { useState } from "react";
import { Achievement } from "@/lib/types";
import { HeatmapDay } from "@/lib/heatmap";

interface AchievementsSectionProps {
  earned: Achievement[];
  heatmapWeeks: HeatmapDay[][];
  justUnlockedIds: string[];
}

function tierClasses(achievement: Achievement): string {
  if (!achievement.tier) return "border-exclusive bg-exclusive-wash text-exclusive";
  if (achievement.tier === 3) return "border-accent bg-accent-wash text-accent";
  if (achievement.tier === 2) return "border-accent bg-accent-wash text-accent";
  return "border-accent text-accent";
}

function tierAnimation(achievement: Achievement, justUnlocked: boolean): string | undefined {
  const animations: string[] = [];
  if (achievement.tier === 3) animations.push("glow-pulse-accent 1.6s ease-out infinite");
  if (justUnlocked) animations.push("screen-shake-big 350ms ease-out both");
  return animations.length > 0 ? animations.join(", ") : undefined;
}

export default function AchievementsSection({ earned, heatmapWeeks, justUnlockedIds }: AchievementsSectionProps) {
  const [celebrating] = useState(() => new Set(justUnlockedIds));

  return (
    <div className="flex w-full max-w-md flex-col gap-4 border-4 border-border bg-surface-raised p-6">
      <div>
        <h2 className="mb-3 font-pixel text-[11px] text-ink">Achievements ({earned.length})</h2>
        {earned.length === 0 ? (
          <p className="text-sm text-ink-muted">Complete quests to start earning badges.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {earned.map((achievement) => (
              <span
                key={achievement.id}
                title={achievement.description}
                style={{ animation: tierAnimation(achievement, celebrating.has(achievement.id)) }}
                className={`border-2 px-2 py-1 text-xs font-semibold ${tierClasses(achievement)}`}
              >
                {achievement.label}
              </span>
            ))}
          </div>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase text-ink-muted">Last 12 weeks</h3>
        <div className="grid grid-flow-col grid-rows-7 gap-1">
          {heatmapWeeks.flatMap((week, weekIndex) =>
            week.map((day, dayIndex) => (
              <div
                key={`${weekIndex}-${dayIndex}`}
                title={`${day.date}: ${day.count} completion${day.count === 1 ? "" : "s"}`}
                className={`h-3 w-3 border border-border ${
                  day.count === 0 ? "bg-surface" : day.count === 1 ? "bg-accent-wash" : "bg-accent"
                }`}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/AchievementsSection.tsx
git commit -m "feat: add achievements badge list and heatmap grid"
```

---

### Task 22: `components/CharacterShop.tsx`

**Files:**
- Create: `components/CharacterShop.tsx`

**Interfaces:**
- Consumes: `CharacterSlot`, `EquippedItems`, `OwnedItem` (Task 1); `CHARACTER_ITEMS`, `CHARACTER_ITEM_COLOR_VAR` (Task 11).
- Produces: `<CharacterShop ownedItems equippedItems spendableBalance onEquip onPurchase />` — consumed by Task 24.

- [ ] **Step 1: Implement**

```tsx
import { CharacterSlot, EquippedItems, OwnedItem } from "@/lib/types";
import { CHARACTER_ITEMS, CHARACTER_ITEM_COLOR_VAR } from "@/lib/characterItems";

interface CharacterShopProps {
  ownedItems: OwnedItem[];
  equippedItems: EquippedItems;
  spendableBalance: number;
  onEquip: (slot: CharacterSlot, itemId: string | null) => void;
  onPurchase: (itemId: string) => void;
}

const SLOTS: CharacterSlot[] = ["hat", "outfit", "accessory"];

export default function CharacterShop({
  ownedItems,
  equippedItems,
  spendableBalance,
  onEquip,
  onPurchase,
}: CharacterShopProps) {
  const ownedIds = new Set(ownedItems.map((o) => o.itemId));

  return (
    <div className="flex w-full max-w-md flex-col gap-6 border-4 border-border bg-surface-raised p-6">
      <div>
        <h2 className="mb-3 font-pixel text-[11px] text-ink">Customize</h2>
        {SLOTS.map((slot) => {
          const owned = CHARACTER_ITEMS.filter((item) => item.slot === slot && ownedIds.has(item.id));
          return (
            <div key={slot} className="mb-3">
              <p className="mb-1 text-xs font-semibold uppercase text-ink-muted">{slot}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onEquip(slot, null)}
                  className={`border-2 px-2 py-1 text-xs font-semibold ${
                    equippedItems[slot] === null ? "border-accent text-accent" : "border-border text-ink-muted"
                  }`}
                >
                  None
                </button>
                {owned.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onEquip(slot, item.id)}
                    style={{ color: CHARACTER_ITEM_COLOR_VAR[item.color] }}
                    className={`border-2 px-2 py-1 text-xs font-semibold ${
                      equippedItems[slot] === item.id ? "border-accent" : "border-border"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                {owned.length === 0 ? <span className="text-xs text-ink-muted">Nothing owned yet.</span> : null}
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-pixel text-[11px] text-ink">Shop</h2>
          <span className="font-mono text-xs font-bold text-accent">{spendableBalance} pts</span>
        </div>
        <div className="flex flex-col gap-2">
          {CHARACTER_ITEMS.filter((item) => item.unlockSource === "shop" && !ownedIds.has(item.id)).map((item) => (
            <div key={item.id} className="flex items-center justify-between border-2 border-border px-3 py-2">
              <span className="text-sm font-semibold" style={{ color: CHARACTER_ITEM_COLOR_VAR[item.color] }}>
                {item.label}
              </span>
              <button
                type="button"
                disabled={spendableBalance < item.cost}
                onClick={() => onPurchase(item.id)}
                className="border-2 border-border bg-accent px-3 py-1 text-xs font-semibold text-accent-content disabled:cursor-not-allowed disabled:opacity-40"
              >
                Buy · {item.cost} pts
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/CharacterShop.tsx
git commit -m "feat: add character customize and shop panel"
```

---

### Task 23: Nav link

**Files:**
- Modify: `components/Nav.tsx`

- [ ] **Step 1: Add the Profile link**

Change:
```tsx
const LINKS = [
  { href: "/", label: "Quest" },
  { href: "/browse", label: "Browse" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/teams", label: "Teams" },
];
```
to:
```tsx
const LINKS = [
  { href: "/", label: "Quest" },
  { href: "/browse", label: "Browse" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/teams", label: "Teams" },
  { href: "/profile", label: "Profile" },
];
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/Nav.tsx
git commit -m "feat: add Profile link to nav"
```

---

### Task 24: `app/profile/page.tsx`

**Files:**
- Create: `app/profile/page.tsx`

**Interfaces:**
- Consumes: `useProfile` (Task 3), `useCharacter` (Task 13), `useAchievements` (Task 14), `usePoints`/`useTeam`/`useCustomTeams`/`useTeamMembers` (existing), `getAllTeams` (existing), `getLeaderboard` (Task 4), `getLevelInfo` (Task 6), `getCategoryPoints` (Task 7), `getHeatmapWeeks` (Task 8), `getSpendableBalance` (Task 12), `IdentityPanel` (Task 19), `StatsPanel` (Task 20), `RadarChart` (Task 18), `AchievementsSection` (Task 21), `CharacterShop` (Task 22).

- [ ] **Step 1: Implement**

```tsx
"use client";

import { useEffect, useMemo } from "react";
import { useProfile } from "@/hooks/useProfile";
import { usePoints } from "@/hooks/usePoints";
import { useTeam } from "@/hooks/useTeam";
import { useCustomTeams } from "@/hooks/useCustomTeams";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { useCharacter } from "@/hooks/useCharacter";
import { useAchievements } from "@/hooks/useAchievements";
import { getAllTeams } from "@/lib/teams";
import { getLeaderboard } from "@/lib/leaderboard";
import { getLevelInfo } from "@/lib/leveling";
import { getCategoryPoints } from "@/lib/categoryStats";
import { getHeatmapWeeks } from "@/lib/heatmap";
import { getSpendableBalance } from "@/lib/wallet";
import IdentityPanel from "@/components/IdentityPanel";
import StatsPanel from "@/components/StatsPanel";
import RadarChart from "@/components/RadarChart";
import AchievementsSection from "@/components/AchievementsSection";
import CharacterShop from "@/components/CharacterShop";

export default function ProfilePage() {
  const { profile, updateProfile, loaded: profileLoaded } = useProfile();
  const { totalPoints, completions, loaded: pointsLoaded } = usePoints();
  const { teamId, loaded: teamLoaded } = useTeam();
  const { customTeams, loaded: customTeamsLoaded } = useCustomTeams();
  const { memberMap, loaded: membersLoaded } = useTeamMembers();
  const character = useCharacter();
  const achievements = useAchievements(completions, totalPoints);

  const loaded =
    profileLoaded &&
    pointsLoaded &&
    teamLoaded &&
    customTeamsLoaded &&
    membersLoaded &&
    character.loaded &&
    achievements.loaded;

  const allTeams = useMemo(() => getAllTeams(customTeams, memberMap), [customTeams, memberMap]);
  const team = allTeams.find((t) => t.id === teamId);
  const players = getLeaderboard(totalPoints, profile.name);
  const levelInfo = getLevelInfo(totalPoints);
  const categoryPoints = getCategoryPoints(completions);
  const heatmapWeeks = getHeatmapWeeks(completions, new Date());
  const spendableBalance = getSpendableBalance(totalPoints, character.ownedItems);

  const newlyEarnedIds = achievements.newlyEarned.map((a) => a.id).join(",");

  useEffect(() => {
    if (!loaded || newlyEarnedIds === "") return;
    achievements.newlyEarned.forEach((achievement) => {
      if (achievement.grantsItemId) character.grantItem(achievement.grantsItemId);
    });
    achievements.markSeen(achievements.newlyEarned.map((a) => a.id));
    // newlyEarnedIds is the stable primitive key for this effect; achievements/character
    // are recreated every render, so including them would refire on every render instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, newlyEarnedIds]);

  if (!loaded) {
    return (
      <div className="flex w-full flex-1 flex-col items-center gap-6">
        <div className="h-64 w-full max-w-md animate-pulse rounded-card border-4 border-border bg-surface-raised" />
      </div>
    );
  }

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="font-pixel text-base tracking-wide text-ink">Profile</h1>
        <p className="mt-1 text-sm text-ink-muted">Your identity, stats, and achievements.</p>
      </div>

      <IdentityPanel
        profile={profile}
        onUpdateProfile={updateProfile}
        appearance={character.appearance}
        onUpdateAppearance={character.updateAppearance}
        equippedItems={character.equippedItems}
      />

      <StatsPanel players={players} team={team} levelInfo={levelInfo} />

      <RadarChart points={categoryPoints} />

      <AchievementsSection
        earned={achievements.earned}
        heatmapWeeks={heatmapWeeks}
        justUnlockedIds={achievements.newlyEarned.map((a) => a.id)}
      />

      <CharacterShop
        ownedItems={character.ownedItems}
        equippedItems={character.equippedItems}
        spendableBalance={spendableBalance}
        onEquip={character.equipItem}
        onPurchase={character.purchaseItem}
      />
    </div>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manual check**

Run: `npm run dev`, open `/profile`. Confirm: name edits persist after reload; skin tone/hair color swatches update the live preview instantly; rank/team/level numbers look sane; the radar chart renders a hexagon; achievements show only what you've actually earned, with a newly-earned badge doing a one-time shake on this load and tier-3 badges permanently glow-pulsing; the heatmap renders 84 cells; the shop's Buy button is disabled when balance is insufficient and enabled otherwise; equipping an item updates the character preview and the choice persists after reload.

- [ ] **Step 4: Commit**

```bash
git add app/profile/page.tsx
git commit -m "feat: assemble the profile page"
```

---

### Task 25: Full verification pass

**Files:** none (verification only)

- [ ] **Step 1: Type check**

Run: `npx tsc --noEmit`
Expected: no errors. Fix any and re-run until clean.

- [ ] **Step 2: Lint**

Run: `npm run lint`
Expected: no warnings or errors. Fix any and re-run until clean.

- [ ] **Step 3: Full test suite**

Run: `npm test`
Expected: all tests pass, including every new `lib/*.test.ts` file added in this plan and every pre-existing test file (`lib/leaderboard.test.ts` is new; `lib/chat.test.ts` was modified — confirm both are green, not just the new ones).

- [ ] **Step 4: Manual walkthrough**

Run: `npm run dev`. Walk through: `/profile` (identity edit + persistence after reload, appearance swatches, stats numbers, radar chart, achievements + heatmap, shop purchase disabling/enabling correctly, equip/unequip persisting after reload), `/leaderboard` (your row shows the face icon, not blank), `/teams` (chat messages show your real name as author, not "You"). Check both light and dark theme.

- [ ] **Step 5: Commit (only if Step 1–2 required fixes)**

```bash
git add -A
git commit -m "fix: resolve lint/type issues from full verification pass"
```
