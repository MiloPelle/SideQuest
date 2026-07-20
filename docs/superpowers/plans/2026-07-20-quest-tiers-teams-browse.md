# Quest Tiers, Teams & Browse — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add date-seeded daily/weekly exclusive quests with bonus points, a fake-seeded teams system with its own leaderboard, and a filterable/sortable Browse page — all local-only, no backend.

**Architecture:** Pure derivation functions compute today's quest pools (regular / 3 daily / 1 weekly) from a seeded PRNG keyed on date strings, so every device gets the same exclusives without a server call. Completions gain a `tier` + `periodKey` so exclusives can be locked after one use per period. Teams reuse the existing fake-seeded-player pattern from the current leaderboard. Two new routes (`/browse`, `/teams`) are added via Next.js file-based routing; existing routes and the visual token system are otherwise untouched.

**Tech Stack:** Next.js 16 (App Router) / React 19 / TypeScript / Tailwind v4, Vitest (new devDependency, for pure-logic unit tests only).

## Global Constraints

- No backend, no accounts — everything persists to `localStorage`, matching the existing pattern in `lib/storage.ts`.
- Regular quests remain unlimited-repeat (no completion tracking) — only daily/weekly exclusives are period-locked.
- Daily bonus = base points × 1.5, weekly bonus = base points × 3, both `Math.round`ed.
- Exactly 3 daily exclusives and 1 weekly exclusive are live at a time; the weekly pick is always excluded from the daily candidate pool so they never collide.
- No new runtime dependency besides `vitest` (devDependency only, used for pure logic tests — hooks/components/pages continue to be verified manually in-browser, matching how phase 1 was verified).
- Reuse existing design tokens (`bg-accent`, `text-accent`, category `bg-cat-*-wash`/`text-cat-*`, `font-mono tabular-nums` for all point figures) — no new ad-hoc colors.
- Follow the existing same-tab localStorage sync pattern: every new persisted value gets a paired `load`/`save` function plus a custom `window.dispatchEvent`/`addEventListener` change event (see `COMPLETIONS_CHANGED_EVENT` in `lib/storage.ts` for the precedent — this exists specifically because the native `storage` event doesn't fire in the tab that made the write).
- Client-only reads on mount (localStorage, `Date.now()`-based randomness) go through `useEffect` with the existing `// eslint-disable-next-line react-hooks/set-state-in-effect` justification-comment pattern, not lazy `useState` initializers — this avoids SSR/hydration mismatches (validated during phase 1).

---

## Task 1: Add Vitest test runner

**Files:**
- Modify: `package.json`

**Interfaces:**
- Produces: `npm run test` command, available to all later tasks that add `*.test.ts` files.

- [ ] **Step 1: Install Vitest**

```bash
npm install --save-dev vitest
```

- [ ] **Step 2: Add the test script**

In `package.json`, add a `"test"` entry to `"scripts"` (alongside the existing `dev`/`build`/`start`/`lint`):

```json
"test": "vitest run"
```

- [ ] **Step 3: Verify the runner executes**

Run: `npx vitest run --passWithNoTests`
Expected: exits with code 0 (no test files exist yet — that's expected at this point).

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add vitest for pure-logic unit tests"
```

---

## Task 2: Seeded random utility

**Files:**
- Create: `lib/seededRandom.ts`
- Test: `lib/seededRandom.test.ts`

**Interfaces:**
- Produces: `pickN<T>(items: T[], n: number, seed: string): T[]` — deterministic, order-independent-of-call-count sampling without replacement. Consumed by Task 4's quest-pool functions.

- [ ] **Step 1: Write the failing tests**

Create `lib/seededRandom.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { pickN } from "./seededRandom";

describe("pickN", () => {
  it("returns the requested number of items", () => {
    const items = ["a", "b", "c", "d", "e"];
    const result = pickN(items, 3, "seed-1");
    expect(result).toHaveLength(3);
  });

  it("returns distinct items with no duplicates", () => {
    const items = ["a", "b", "c", "d", "e"];
    const result = pickN(items, 5, "seed-2");
    expect(new Set(result).size).toBe(5);
  });

  it("is deterministic for the same seed", () => {
    const items = ["a", "b", "c", "d", "e", "f", "g", "h"];
    const first = pickN(items, 4, "2026-07-20");
    const second = pickN(items, 4, "2026-07-20");
    expect(second).toEqual(first);
  });

  it("differs across different seeds", () => {
    const items = ["a", "b", "c", "d", "e", "f", "g", "h"];
    const a = pickN(items, 4, "2026-07-20");
    const b = pickN(items, 4, "2026-07-21");
    expect(b).not.toEqual(a);
  });

  it("caps at the pool size when n exceeds it", () => {
    const items = ["a", "b"];
    const result = pickN(items, 5, "seed-3");
    expect(result).toHaveLength(2);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run lib/seededRandom.test.ts`
Expected: FAIL — `Cannot find module './seededRandom'` (file doesn't exist yet).

- [ ] **Step 3: Implement the seeded RNG**

Create `lib/seededRandom.ts`:

```ts
function hashStringToInt(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (Math.imul(31, hash) + input.charCodeAt(i)) | 0;
  }
  return hash;
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return function random() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickN<T>(items: T[], n: number, seed: string): T[] {
  const random = mulberry32(hashStringToInt(seed));
  const pool = [...items];
  const count = Math.min(n, pool.length);
  const result: T[] = [];
  for (let i = 0; i < count; i++) {
    const index = Math.floor(random() * pool.length);
    result.push(pool[index]);
    pool.splice(index, 1);
  }
  return result;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run lib/seededRandom.test.ts`
Expected: PASS (5/5 tests).

- [ ] **Step 5: Commit**

```bash
git add lib/seededRandom.ts lib/seededRandom.test.ts
git commit -m "feat: add deterministic seeded sampling utility"
```

---

## Task 3: Add the QuestTier type

**Files:**
- Modify: `lib/types.ts`

**Interfaces:**
- Produces: `QuestTier = "regular" | "daily" | "weekly"`. Consumed by Task 4 (`lib/quests.ts`) and Task 5 (`Completion`, `hooks/usePoints.ts`).

- [ ] **Step 1: Add the type**

In `lib/types.ts`, add after the existing `Difficulty` type (line 9):

```ts
export type QuestTier = "regular" | "daily" | "weekly";
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors (this is an additive, unused-so-far export).

- [ ] **Step 3: Commit**

```bash
git add lib/types.ts
git commit -m "feat: add QuestTier type"
```

---

## Task 4: Quest pools and bonus point math

**Files:**
- Modify: `lib/quests.ts`
- Test: `lib/quests.test.ts`

**Interfaces:**
- Consumes: `pickN` (Task 2), `QuestTier` (Task 3).
- Produces: `getDateKey(date: Date): string`, `getWeekKey(date: Date): string`, `getDailyExclusiveQuests(date: Date): Quest[]`, `getWeeklyExclusiveQuest(date: Date): Quest`, `getRegularPool(date: Date): Quest[]`, `pickRandomQuest(pool: Quest[], excludeId?: string): Quest`, `awardedPointsFor(quest: Quest, tier: QuestTier): number`, `DAILY_BONUS_MULTIPLIER`, `WEEKLY_BONUS_MULTIPLIER`. Consumed by Task 5 (`usePoints`), Task 6 tests, Task 11 (Home), Task 14 (Browse).
- Note: this task is purely additive — the existing `getRandomQuest` export stays untouched here (it's removed in Task 11, together with its only call site, to avoid an intermediate broken build).

- [ ] **Step 1: Write the failing tests**

Create `lib/quests.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  QUESTS,
  awardedPointsFor,
  getDailyExclusiveQuests,
  getDateKey,
  getRegularPool,
  getWeekKey,
  getWeeklyExclusiveQuest,
  pickRandomQuest,
} from "./quests";

describe("getDateKey", () => {
  it("formats a local date as YYYY-MM-DD", () => {
    expect(getDateKey(new Date(2026, 6, 20))).toBe("2026-07-20");
  });
});

describe("getWeekKey", () => {
  it("returns the same key for two dates in the same 7-day bucket", () => {
    const a = getWeekKey(new Date(2026, 6, 20));
    const b = getWeekKey(new Date(2026, 6, 21));
    expect(a).toBe(b);
  });

  it("returns a different key a week later", () => {
    const a = getWeekKey(new Date(2026, 6, 20));
    const b = getWeekKey(new Date(2026, 6, 27));
    expect(a).not.toBe(b);
  });
});

describe("getDailyExclusiveQuests", () => {
  it("picks the same 3 quests for 2026-07-20 every time", () => {
    const date = new Date(2026, 6, 20);
    const ids = getDailyExclusiveQuests(date).map((q) => q.id);
    expect(ids).toEqual(["travel-3", "adventure-4", "wellness-3"]);
  });

  it("picks a different set on a different day", () => {
    const today = getDailyExclusiveQuests(new Date(2026, 6, 20)).map((q) => q.id);
    const tomorrow = getDailyExclusiveQuests(new Date(2026, 6, 21)).map((q) => q.id);
    expect(tomorrow).not.toEqual(today);
  });
});

describe("getWeeklyExclusiveQuest", () => {
  it("picks creative-2 for the week of 2026-07-20", () => {
    expect(getWeeklyExclusiveQuest(new Date(2026, 6, 20)).id).toBe("creative-2");
  });

  it("never matches that day's daily exclusives", () => {
    const date = new Date(2026, 6, 20);
    const dailyIds = getDailyExclusiveQuests(date).map((q) => q.id);
    const weeklyId = getWeeklyExclusiveQuest(date).id;
    expect(dailyIds).not.toContain(weeklyId);
  });
});

describe("getRegularPool", () => {
  it("excludes today's 4 exclusive quests", () => {
    const date = new Date(2026, 6, 20);
    const regular = getRegularPool(date);
    expect(regular).toHaveLength(QUESTS.length - 4);
    const regularIds = new Set(regular.map((q) => q.id));
    expect(regularIds.has("travel-3")).toBe(false);
    expect(regularIds.has("adventure-4")).toBe(false);
    expect(regularIds.has("wellness-3")).toBe(false);
    expect(regularIds.has("creative-2")).toBe(false);
  });
});

describe("pickRandomQuest", () => {
  it("returns an item from the given pool", () => {
    const pool = QUESTS.slice(0, 3);
    const picked = pickRandomQuest(pool);
    expect(pool.map((q) => q.id)).toContain(picked.id);
  });

  it("excludes the given id when the pool has other options", () => {
    const pool = QUESTS.slice(0, 2);
    const picked = pickRandomQuest(pool, pool[0].id);
    expect(picked.id).toBe(pool[1].id);
  });
});

describe("awardedPointsFor", () => {
  const easyQuest = QUESTS.find((q) => q.id === "travel-1")!;

  it("returns base points for a regular quest", () => {
    expect(awardedPointsFor(easyQuest, "regular")).toBe(10);
  });

  it("applies the 1.5x daily bonus, rounded", () => {
    expect(awardedPointsFor(easyQuest, "daily")).toBe(15);
  });

  it("applies the 3x weekly bonus", () => {
    expect(awardedPointsFor(easyQuest, "weekly")).toBe(30);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run lib/quests.test.ts`
Expected: FAIL — the new exports (`getDateKey`, etc.) don't exist yet.

- [ ] **Step 3: Implement the pool and bonus math**

In `lib/quests.ts`, change line 1 to also import `QuestTier` and `pickN`:

```ts
import { Quest, QuestTier } from "./types";
import { pickN } from "./seededRandom";
```

Then append the following after the existing `getRandomQuest` function (after line 218, keeping `getRandomQuest` itself unchanged for now):

```ts
const DAILY_EXCLUSIVE_COUNT = 3;
export const DAILY_BONUS_MULTIPLIER = 1.5;
export const WEEKLY_BONUS_MULTIPLIER = 3;

export function getDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getWeekKey(date: Date): string {
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  return String(Math.floor(date.getTime() / weekMs));
}

export function getDailyExclusiveQuests(date: Date): Quest[] {
  const activeQuests = QUESTS.filter((q) => q.isActive);
  return pickN(activeQuests, DAILY_EXCLUSIVE_COUNT, `daily:${getDateKey(date)}`);
}

export function getWeeklyExclusiveQuest(date: Date): Quest {
  const activeQuests = QUESTS.filter((q) => q.isActive);
  const dailyIds = new Set(getDailyExclusiveQuests(date).map((q) => q.id));
  const candidates = activeQuests.filter((q) => !dailyIds.has(q.id));
  return pickN(candidates, 1, `weekly:${getWeekKey(date)}`)[0];
}

export function getRegularPool(date: Date): Quest[] {
  const exclusiveIds = new Set([
    ...getDailyExclusiveQuests(date).map((q) => q.id),
    getWeeklyExclusiveQuest(date).id,
  ]);
  return QUESTS.filter((q) => q.isActive && !exclusiveIds.has(q.id));
}

export function pickRandomQuest(pool: Quest[], excludeId?: string): Quest {
  const candidates = pool.filter((q) => excludeId === undefined || q.id !== excludeId);
  const finalPool = candidates.length > 0 ? candidates : pool;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

export function awardedPointsFor(quest: Quest, tier: QuestTier): number {
  if (tier === "daily") return Math.round(quest.points * DAILY_BONUS_MULTIPLIER);
  if (tier === "weekly") return Math.round(quest.points * WEEKLY_BONUS_MULTIPLIER);
  return quest.points;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run lib/quests.test.ts`
Expected: PASS (all tests).

- [ ] **Step 5: Verify the full project still compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add lib/quests.ts lib/quests.test.ts
git commit -m "feat: derive daily/weekly exclusive quest pools and bonus points"
```

---

## Task 5: Completion tiers in the points hook

**Files:**
- Modify: `lib/types.ts`
- Modify: `hooks/usePoints.ts`

**Interfaces:**
- Consumes: `awardedPointsFor` (Task 4), `QuestTier` (Task 3).
- Produces: `Completion.tier: QuestTier`, `Completion.periodKey: string | null`; `addCompletion(quest: Quest, tier?: QuestTier, periodKey?: string | null): void` (both new params optional, defaulting to `"regular"`/`null` so existing 1-argument call sites keep compiling unchanged). Consumed by Task 6 tests, Task 11 (Home, unchanged call site), Task 14 (Browse, explicit tier/periodKey).
- This task must add the two `Completion` fields **and** fix the one place that constructs a `Completion` object literal (`usePoints.ts`) together — adding a required field to the type without updating its only construction site would leave the build broken between steps.

- [ ] **Step 1: Extend the Completion type**

In `lib/types.ts`, replace the `Completion` interface (lines 32-38):

```ts
export interface Completion {
  id: string;
  questId: string;
  playerId: string;
  completedAt: string;
  pointsAwarded: number;
  tier: QuestTier;
  periodKey: string | null;
}
```

- [ ] **Step 2: Update usePoints to populate the new fields**

Replace the full contents of `hooks/usePoints.ts`:

```ts
"use client";

import { useCallback, useEffect, useState } from "react";
import { Completion, Quest, QuestTier } from "@/lib/types";
import { awardedPointsFor } from "@/lib/quests";
import {
  loadCompletions,
  saveCompletions,
  COMPLETIONS_KEY,
  COMPLETIONS_CHANGED_EVENT,
} from "@/lib/storage";

export function usePoints() {
  const [completions, setCompletions] = useState<Completion[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // localStorage is unavailable during SSR, so the real value can only be read client-side.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCompletions(loadCompletions());
    setLoaded(true);

    function refresh() {
      setCompletions(loadCompletions());
    }
    function onStorage(e: StorageEvent) {
      if (e.key === COMPLETIONS_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(COMPLETIONS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(COMPLETIONS_CHANGED_EVENT, refresh);
    };
  }, []);

  const addCompletion = useCallback(
    (quest: Quest, tier: QuestTier = "regular", periodKey: string | null = null) => {
      const next: Completion[] = [
        ...completions,
        {
          id: crypto.randomUUID(),
          questId: quest.id,
          playerId: "you",
          completedAt: new Date().toISOString(),
          pointsAwarded: awardedPointsFor(quest, tier),
          tier,
          periodKey,
        },
      ];
      saveCompletions(next);
      setCompletions(next);
    },
    [completions]
  );

  const totalPoints = completions.reduce((sum, c) => sum + c.pointsAwarded, 0);

  return { totalPoints, completions, addCompletion, loaded };
}
```

- [ ] **Step 3: Verify the project compiles**

Run: `npx tsc --noEmit`
Expected: no errors — `app/page.tsx`'s existing `addCompletion(quest)` call still type-checks because the new parameters are optional.

- [ ] **Step 4: Commit**

```bash
git add lib/types.ts hooks/usePoints.ts
git commit -m "feat: track completion tier and period on points hook"
```

(No unit test here — this hook touches React state and `window`; it's verified end-to-end in the browser in Task 16, consistent with how `usePoints` was verified in phase 1.)

---

## Task 6: Completion period-lock predicate

**Files:**
- Create: `lib/completions.ts`
- Test: `lib/completions.test.ts`

**Interfaces:**
- Consumes: `Completion`, `QuestTier` (from `lib/types.ts`, Task 5/3).
- Produces: `isCompletedInPeriod(completions: Completion[], questId: string, tier: QuestTier, periodKey: string): boolean`. Consumed by Task 14 (Browse page's locked-state check).

- [ ] **Step 1: Write the failing tests**

Create `lib/completions.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isCompletedInPeriod } from "./completions";
import { Completion } from "./types";

function makeCompletion(overrides: Partial<Completion> = {}): Completion {
  return {
    id: "c1",
    questId: "travel-3",
    playerId: "you",
    completedAt: "2026-07-20T12:00:00.000Z",
    pointsAwarded: 15,
    tier: "daily",
    periodKey: "2026-07-20",
    ...overrides,
  };
}

describe("isCompletedInPeriod", () => {
  it("returns true for a matching questId/tier/periodKey", () => {
    const completions = [makeCompletion()];
    expect(isCompletedInPeriod(completions, "travel-3", "daily", "2026-07-20")).toBe(true);
  });

  it("returns false for a different quest", () => {
    const completions = [makeCompletion()];
    expect(isCompletedInPeriod(completions, "travel-1", "daily", "2026-07-20")).toBe(false);
  });

  it("returns false for a different period", () => {
    const completions = [makeCompletion({ periodKey: "2026-07-19" })];
    expect(isCompletedInPeriod(completions, "travel-3", "daily", "2026-07-20")).toBe(false);
  });

  it("returns false for a different tier", () => {
    const completions = [makeCompletion({ tier: "daily", periodKey: "2026-07-20" })];
    expect(isCompletedInPeriod(completions, "travel-3", "weekly", "2950")).toBe(false);
  });

  it("returns false against an empty completions list", () => {
    expect(isCompletedInPeriod([], "travel-3", "daily", "2026-07-20")).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run lib/completions.test.ts`
Expected: FAIL — `Cannot find module './completions'`.

- [ ] **Step 3: Implement the predicate**

Create `lib/completions.ts`:

```ts
import { Completion, QuestTier } from "./types";

export function isCompletedInPeriod(
  completions: Completion[],
  questId: string,
  tier: QuestTier,
  periodKey: string
): boolean {
  return completions.some(
    (c) => c.questId === questId && c.tier === tier && c.periodKey === periodKey
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run lib/completions.test.ts`
Expected: PASS (5/5 tests).

- [ ] **Step 5: Commit**

```bash
git add lib/completions.ts lib/completions.test.ts
git commit -m "feat: add once-per-period completion lock predicate"
```

---

## Task 7: Team selection persistence

**Files:**
- Modify: `lib/storage.ts`

**Interfaces:**
- Produces: `loadTeamId(): string | null`, `saveTeamId(teamId: string): void`, `TEAM_KEY`, `TEAM_CHANGED_EVENT`. Consumed by Task 9 (`useTeam`).

- [ ] **Step 1: Extend storage.ts**

Replace the full contents of `lib/storage.ts`:

```ts
import { Completion } from "./types";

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

export { COMPLETIONS_KEY, COMPLETIONS_CHANGED_EVENT, TEAM_KEY, TEAM_CHANGED_EVENT };
```

- [ ] **Step 2: Verify the project compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add lib/storage.ts
git commit -m "feat: add team selection persistence"
```

(No unit test — guarded entirely by `typeof window === "undefined"`, so a Node-environment test would only exercise the early-return branch. Verified in the browser in Task 16.)

---

## Task 8: Team data and standings math

**Files:**
- Modify: `lib/types.ts`
- Create: `lib/teams.ts`
- Create: `lib/teamLeaderboard.ts`
- Test: `lib/teamLeaderboard.test.ts`

**Interfaces:**
- Produces: `Team { id, name, emoji, basePoints }`, `TEAMS: Team[]`, `DEFAULT_TEAM_ID: string`, `TeamStanding extends Team { totalPoints: number; isCurrentTeam: boolean }`, `getTeamLeaderboard(currentTeamId: string, yourPoints: number): TeamStanding[]`. Consumed by Task 9 (`useTeam`), Task 12 (`TeamLeaderboardList`), Task 13 (Teams page).

- [ ] **Step 1: Add the Team type**

In `lib/types.ts`, add at the end of the file:

```ts
export interface Team {
  id: string;
  name: string;
  emoji: string;
  basePoints: number;
}
```

- [ ] **Step 2: Add the fake team seed data**

Create `lib/teams.ts`:

```ts
import { Team } from "./types";

export const TEAMS: Team[] = [
  { id: "team-comets", name: "Comets", emoji: "☄️", basePoints: 210 },
  { id: "team-otters", name: "Otters", emoji: "🦦", basePoints: 165 },
  { id: "team-foxes", name: "Foxes", emoji: "🦊", basePoints: 130 },
  { id: "team-owls", name: "Owls", emoji: "🦉", basePoints: 95 },
];

export const DEFAULT_TEAM_ID = TEAMS[0].id;
```

- [ ] **Step 3: Write the failing tests for standings math**

Create `lib/teamLeaderboard.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getTeamLeaderboard } from "./teamLeaderboard";
import { TEAMS } from "./teams";

describe("getTeamLeaderboard", () => {
  it("adds the current team's points to its base and marks it current", () => {
    const standings = getTeamLeaderboard("team-otters", 50);
    const otters = standings.find((t) => t.id === "team-otters")!;
    expect(otters.totalPoints).toBe(215);
    expect(otters.isCurrentTeam).toBe(true);
  });

  it("leaves other teams at their base points", () => {
    const standings = getTeamLeaderboard("team-otters", 50);
    const comets = standings.find((t) => t.id === "team-comets")!;
    expect(comets.totalPoints).toBe(210);
    expect(comets.isCurrentTeam).toBe(false);
  });

  it("sorts by total points descending", () => {
    const standings = getTeamLeaderboard("team-otters", 50);
    expect(standings.map((t) => t.id)).toEqual([
      "team-otters",
      "team-comets",
      "team-foxes",
      "team-owls",
    ]);
  });

  it("returns every team even with zero contribution", () => {
    const standings = getTeamLeaderboard("team-owls", 0);
    expect(standings).toHaveLength(TEAMS.length);
  });
});
```

- [ ] **Step 4: Run tests to verify they fail**

Run: `npx vitest run lib/teamLeaderboard.test.ts`
Expected: FAIL — `Cannot find module './teamLeaderboard'`.

- [ ] **Step 5: Implement the standings function**

Create `lib/teamLeaderboard.ts`:

```ts
import { TEAMS } from "./teams";
import { Team } from "./types";

export interface TeamStanding extends Team {
  totalPoints: number;
  isCurrentTeam: boolean;
}

export function getTeamLeaderboard(currentTeamId: string, yourPoints: number): TeamStanding[] {
  return TEAMS.map((team) => ({
    ...team,
    totalPoints: team.basePoints + (team.id === currentTeamId ? yourPoints : 0),
    isCurrentTeam: team.id === currentTeamId,
  })).sort((a, b) => b.totalPoints - a.totalPoints);
}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx vitest run lib/teamLeaderboard.test.ts`
Expected: PASS (4/4 tests).

- [ ] **Step 7: Verify the project compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 8: Commit**

```bash
git add lib/types.ts lib/teams.ts lib/teamLeaderboard.ts lib/teamLeaderboard.test.ts
git commit -m "feat: add fake teams and team standings math"
```

---

## Task 9: useTeam hook

**Files:**
- Create: `hooks/useTeam.ts`

**Interfaces:**
- Consumes: `loadTeamId`, `saveTeamId`, `TEAM_KEY`, `TEAM_CHANGED_EVENT` (Task 7), `DEFAULT_TEAM_ID` (Task 8).
- Produces: `useTeam(): { teamId: string; selectTeam: (id: string) => void; loaded: boolean }`. Consumed by Task 13 (Teams page).

- [ ] **Step 1: Implement the hook**

Create `hooks/useTeam.ts`:

```ts
"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_TEAM_ID } from "@/lib/teams";
import { loadTeamId, saveTeamId, TEAM_KEY, TEAM_CHANGED_EVENT } from "@/lib/storage";

export function useTeam() {
  const [teamId, setTeamId] = useState<string>(DEFAULT_TEAM_ID);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // localStorage is unavailable during SSR, so the real value can only be read client-side.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTeamId(loadTeamId() ?? DEFAULT_TEAM_ID);
    setLoaded(true);

    function refresh() {
      setTeamId(loadTeamId() ?? DEFAULT_TEAM_ID);
    }
    function onStorage(e: StorageEvent) {
      if (e.key === TEAM_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(TEAM_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(TEAM_CHANGED_EVENT, refresh);
    };
  }, []);

  const selectTeam = useCallback((id: string) => {
    saveTeamId(id);
    setTeamId(id);
  }, []);

  return { teamId, selectTeam, loaded };
}
```

- [ ] **Step 2: Verify the project compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add hooks/useTeam.ts
git commit -m "feat: add useTeam hook for team selection"
```

(No unit test — same rationale as Task 5. Verified in the browser in Task 16.)

---

## Task 10: QuestCard tier badge, locked state, compact mode

**Files:**
- Modify: `components/QuestCard.tsx`

**Interfaces:**
- Consumes: `QuestTier` (Task 3).
- Produces: `QuestCard` now accepts optional `tier?`, `awardedPoints?`, `locked?`, `compact?` props, and `onSkip` becomes optional. All new props default such that the **existing** call site in `app/page.tsx` (which passes none of them) renders identically to before. Consumed unchanged by Task 11 (Home), and with explicit values by Task 14 (Browse).

- [ ] **Step 1: Replace the component**

Replace the full contents of `components/QuestCard.tsx`:

```tsx
import { Quest, QuestTier } from "@/lib/types";

const CATEGORY_STYLE: Record<Quest["category"], { emoji: string; classes: string }> = {
  travel: { emoji: "✈️", classes: "bg-cat-travel-wash text-cat-travel" },
  social: { emoji: "👥", classes: "bg-cat-social-wash text-cat-social" },
  creative: { emoji: "🎨", classes: "bg-cat-creative-wash text-cat-creative" },
  adventure: { emoji: "🧭", classes: "bg-cat-adventure-wash text-cat-adventure" },
  wellness: { emoji: "🌿", classes: "bg-cat-wellness-wash text-cat-wellness" },
  learning: { emoji: "📚", classes: "bg-cat-learning-wash text-cat-learning" },
};

const TIER_LABEL: Partial<Record<QuestTier, string>> = {
  daily: "Today",
  weekly: "This Week",
};

const LOCKED_LABEL: Partial<Record<QuestTier, string>> = {
  daily: "Completed today",
  weekly: "Completed this week",
};

interface QuestCardProps {
  quest: Quest;
  onComplete: () => void;
  onSkip?: () => void;
  justCompleted: boolean;
  tier?: QuestTier;
  awardedPoints?: number;
  locked?: boolean;
  compact?: boolean;
}

export default function QuestCard({
  quest,
  onComplete,
  onSkip,
  justCompleted,
  tier = "regular",
  awardedPoints = quest.points,
  locked = false,
  compact = false,
}: QuestCardProps) {
  const category = CATEGORY_STYLE[quest.category];
  const tierLabel = TIER_LABEL[tier];

  return (
    <div
      className={`w-full ${compact ? "" : "max-w-md"} animate-[crossfade-in_250ms_cubic-bezier(0.16,1,0.3,1)_both] rounded-card border border-border bg-surface-raised ${compact ? "p-4" : "p-6"}`}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${category.classes}`}>
            {category.emoji} {quest.category}
          </span>
          {tierLabel ? (
            <span className="rounded-full bg-accent-wash px-3 py-1 text-xs font-semibold text-accent">
              {tierLabel}
            </span>
          ) : null}
        </div>
        <span className="font-mono text-sm font-semibold tabular-nums text-accent">
          {awardedPoints} pts
        </span>
      </div>

      <h2 className="mb-2 text-xl font-bold text-ink">{quest.title}</h2>
      <p className="mb-6 text-sm text-ink-muted">{quest.description}</p>

      {justCompleted ? (
        <div className="animate-[fade-in-scale_200ms_cubic-bezier(0.16,1,0.3,1)_both] rounded-control bg-success-wash px-4 py-3 text-center text-sm font-semibold text-success">
          Quest complete! +{awardedPoints} pts
        </div>
      ) : locked ? (
        <div className="rounded-control border border-border px-4 py-2 text-center text-sm font-semibold text-ink-muted">
          {LOCKED_LABEL[tier]}
        </div>
      ) : (
        <div className="flex gap-3">
          <button
            onClick={onComplete}
            className="flex-1 rounded-control bg-accent px-4 py-2 text-sm font-semibold text-accent-content transition-[background-color,transform] duration-150 hover:bg-accent-strong active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised"
          >
            Complete
          </button>
          {onSkip ? (
            <button
              onClick={onSkip}
              className="flex-1 rounded-control border border-border px-4 py-2 text-sm font-semibold text-ink transition-[background-color,transform] duration-150 hover:bg-accent-wash active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised"
            >
              New Quest
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify the project compiles**

Run: `npx tsc --noEmit`
Expected: no errors — `app/page.tsx`'s existing `<QuestCard quest={quest} onComplete={...} onSkip={...} justCompleted={...} />` still type-checks.

- [ ] **Step 3: Commit**

```bash
git add components/QuestCard.tsx
git commit -m "feat: add tier badge, locked state, and compact mode to QuestCard"
```

(Visual verification — badge rendering, locked state styling — happens in Task 16's browser pass, since Home's rendering should be pixel-identical to before at this point and there's no consumer of the new props yet.)

---

## Task 11: Home draws from the regular pool

**Files:**
- Modify: `app/page.tsx`
- Modify: `lib/quests.ts` (remove now-unused `getRandomQuest`)

**Interfaces:**
- Consumes: `getRegularPool`, `pickRandomQuest` (Task 4).
- This task removes `lib/quests.ts`'s old `getRandomQuest` export and updates its only call site together, since removing an export and leaving a stale caller would break the build.

- [ ] **Step 1: Remove the old getRandomQuest export**

In `lib/quests.ts`, delete this function (originally lines 212-218, now located just before the code added in Task 4):

```ts
export function getRandomQuest(excludeId?: string): Quest {
  const pool = QUESTS.filter(
    (q) => q.isActive && (excludeId === undefined || q.id !== excludeId)
  );
  const candidates = pool.length > 0 ? pool : QUESTS.filter((q) => q.isActive);
  return candidates[Math.floor(Math.random() * candidates.length)];
}
```

- [ ] **Step 2: Update Home to source from the regular pool**

Replace the full contents of `app/page.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import QuestCard from "@/components/QuestCard";
import { getRegularPool, pickRandomQuest } from "@/lib/quests";
import { Quest } from "@/lib/types";
import { usePoints } from "@/hooks/usePoints";

export default function Home() {
  const [quest, setQuest] = useState<Quest | null>(null);
  const [justCompleted, setJustCompleted] = useState(false);
  const { addCompletion } = usePoints();

  useEffect(() => {
    // Random must run client-only: picking it during render would mismatch SSR output.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuest(pickRandomQuest(getRegularPool(new Date())));
  }, []);

  function nextQuest(excludeId?: string) {
    setJustCompleted(false);
    setQuest(pickRandomQuest(getRegularPool(new Date()), excludeId));
  }

  function handleComplete() {
    if (!quest) return;
    addCompletion(quest);
    setJustCompleted(true);
    setTimeout(() => nextQuest(quest.id), 1400);
  }

  function handleSkip() {
    nextQuest(quest?.id);
  }

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Bored? Here&apos;s your quest.</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Complete it to earn points and climb the leaderboard.
        </p>
      </div>

      {quest ? (
        <QuestCard
          key={quest.id}
          quest={quest}
          onComplete={handleComplete}
          onSkip={handleSkip}
          justCompleted={justCompleted}
        />
      ) : (
        <div className="h-64 w-full max-w-md animate-pulse rounded-card border border-border bg-surface-raised" />
      )}
    </div>
  );
}
```

- [ ] **Step 3: Verify the project compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Run the full test suite**

Run: `npx vitest run`
Expected: all existing tests still pass (Home's changes don't touch tested logic, just which pool it calls).

- [ ] **Step 5: Commit**

```bash
git add app/page.tsx lib/quests.ts
git commit -m "feat: home screen rolls from today's regular (non-exclusive) pool"
```

---

## Task 12: Team leaderboard list component

**Files:**
- Create: `components/TeamLeaderboardList.tsx`

**Interfaces:**
- Consumes: `TeamStanding` (Task 8).
- Produces: `<TeamLeaderboardList teams={TeamStanding[]} />`. Consumed by Task 13 (Teams page).

- [ ] **Step 1: Implement the component**

Create `components/TeamLeaderboardList.tsx`, mirroring the existing `components/LeaderboardList.tsx` row pattern:

```tsx
import { TeamStanding } from "@/lib/teamLeaderboard";

interface TeamLeaderboardListProps {
  teams: TeamStanding[];
}

export default function TeamLeaderboardList({ teams }: TeamLeaderboardListProps) {
  return (
    <ol className="w-full max-w-md divide-y divide-border overflow-hidden rounded-card border border-border bg-surface-raised">
      {teams.map((team, index) => (
        <li
          key={team.id}
          style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
          className={`flex animate-[row-in_280ms_cubic-bezier(0.16,1,0.3,1)_both] items-center gap-3 px-4 py-3 ${
            team.isCurrentTeam ? "bg-accent-wash" : ""
          }`}
        >
          <span
            className={`w-6 font-mono text-sm tabular-nums ${
              index === 0 ? "font-bold text-accent" : "font-semibold text-ink-muted"
            }`}
          >
            {index + 1}
          </span>
          <span className="text-xl">{team.emoji}</span>
          <span className="flex-1 text-sm font-semibold text-ink">{team.name}</span>
          <span className="font-mono text-sm font-bold tabular-nums text-accent">
            {team.totalPoints} pts
          </span>
        </li>
      ))}
    </ol>
  );
}
```

- [ ] **Step 2: Verify the project compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/TeamLeaderboardList.tsx
git commit -m "feat: add TeamLeaderboardList component"
```

---

## Task 13: Teams page

**Files:**
- Create: `app/teams/page.tsx`

**Interfaces:**
- Consumes: `useTeam` (Task 9), `usePoints` (existing), `getTeamLeaderboard`, `TEAMS` (Task 8), `TeamLeaderboardList` (Task 12).
- Produces: the `/teams` route (reachable directly by URL even before Nav links to it).

- [ ] **Step 1: Implement the page**

Create `app/teams/page.tsx`:

```tsx
"use client";

import { useTeam } from "@/hooks/useTeam";
import { usePoints } from "@/hooks/usePoints";
import { getTeamLeaderboard } from "@/lib/teamLeaderboard";
import { TEAMS } from "@/lib/teams";
import TeamLeaderboardList from "@/components/TeamLeaderboardList";

export default function TeamsPage() {
  const { teamId, selectTeam, loaded: teamLoaded } = useTeam();
  const { totalPoints, loaded: pointsLoaded } = usePoints();
  const loaded = teamLoaded && pointsLoaded;
  const standings = loaded ? getTeamLeaderboard(teamId, totalPoints) : [];

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Teams</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Pick a team. Your points count toward its total.
        </p>
      </div>

      <div className="grid w-full max-w-md grid-cols-2 gap-3">
        {TEAMS.map((team) => (
          <button
            key={team.id}
            onClick={() => selectTeam(team.id)}
            className={`rounded-card border p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
              team.id === teamId
                ? "border-accent bg-accent-wash"
                : "border-border bg-surface-raised hover:bg-accent-wash"
            }`}
          >
            <div className="text-xl">{team.emoji}</div>
            <div className="mt-1 text-sm font-semibold text-ink">{team.name}</div>
          </button>
        ))}
      </div>

      {loaded ? (
        <TeamLeaderboardList teams={standings} />
      ) : (
        <div className="h-48 w-full max-w-md animate-pulse rounded-card border border-border bg-surface-raised" />
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify the project compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add app/teams/page.tsx
git commit -m "feat: add Teams page with picker and team leaderboard"
```

---

## Task 14: Browse page

**Files:**
- Create: `app/browse/page.tsx`

**Interfaces:**
- Consumes: `getDailyExclusiveQuests`, `getWeeklyExclusiveQuest`, `getRegularPool`, `getDateKey`, `getWeekKey`, `awardedPointsFor` (Task 4), `isCompletedInPeriod` (Task 6), `usePoints` (Task 5), `QuestCard` (Task 10).
- Produces: the `/browse` route.

- [ ] **Step 1: Implement the page**

Create `app/browse/page.tsx`:

```tsx
"use client";

import { useMemo, useState } from "react";
import QuestCard from "@/components/QuestCard";
import {
  awardedPointsFor,
  getDailyExclusiveQuests,
  getDateKey,
  getRegularPool,
  getWeekKey,
  getWeeklyExclusiveQuest,
} from "@/lib/quests";
import { isCompletedInPeriod } from "@/lib/completions";
import { usePoints } from "@/hooks/usePoints";
import { Quest, QuestCategory, QuestTier } from "@/lib/types";

const CATEGORIES: QuestCategory[] = [
  "travel",
  "social",
  "creative",
  "adventure",
  "wellness",
  "learning",
];

interface LiveQuest {
  quest: Quest;
  tier: QuestTier;
  periodKey: string | null;
}

export default function BrowsePage() {
  const { completions, addCompletion, loaded } = usePoints();
  const [category, setCategory] = useState<QuestCategory | "all">("all");
  const [sort, setSort] = useState<"points-desc" | "points-asc">("points-desc");

  const liveQuests = useMemo<LiveQuest[]>(() => {
    const now = new Date();
    const dateKey = getDateKey(now);
    const weekKey = getWeekKey(now);
    const daily = getDailyExclusiveQuests(now).map((quest) => ({
      quest,
      tier: "daily" as const,
      periodKey: dateKey,
    }));
    const weekly = {
      quest: getWeeklyExclusiveQuest(now),
      tier: "weekly" as const,
      periodKey: weekKey,
    };
    const regular = getRegularPool(now).map((quest) => ({
      quest,
      tier: "regular" as const,
      periodKey: null,
    }));
    return [...daily, weekly, ...regular];
  }, []);

  const visible = liveQuests
    .filter((lq) => category === "all" || lq.quest.category === category)
    .sort((a, b) => {
      const diff = awardedPointsFor(a.quest, a.tier) - awardedPointsFor(b.quest, b.tier);
      return sort === "points-desc" ? -diff : diff;
    });

  function handleComplete(lq: LiveQuest) {
    addCompletion(lq.quest, lq.tier, lq.periodKey);
  }

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Browse quests</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Everything live today, including today&apos;s and this week&apos;s exclusives.
        </p>
      </div>

      <div className="flex w-full max-w-3xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategory("all")}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-150 ${
              category === "all"
                ? "bg-accent text-accent-content"
                : "bg-surface-raised text-ink-muted hover:text-ink"
            }`}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition-colors duration-150 ${
                category === cat
                  ? "bg-accent text-accent-content"
                  : "bg-surface-raised text-ink-muted hover:text-ink"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <button
          onClick={() => setSort(sort === "points-desc" ? "points-asc" : "points-desc")}
          className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-ink-muted hover:text-ink"
        >
          Points: {sort === "points-desc" ? "High to low" : "Low to high"}
        </button>
      </div>

      {loaded ? (
        <div className="grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
          {visible.map((lq) => (
            <QuestCard
              key={`${lq.tier}-${lq.quest.id}`}
              quest={lq.quest}
              tier={lq.tier}
              awardedPoints={awardedPointsFor(lq.quest, lq.tier)}
              onComplete={() => handleComplete(lq)}
              justCompleted={false}
              locked={
                lq.tier !== "regular" &&
                lq.periodKey !== null &&
                isCompletedInPeriod(completions, lq.quest.id, lq.tier, lq.periodKey)
              }
              compact
            />
          ))}
        </div>
      ) : (
        <div className="h-64 w-full max-w-3xl animate-pulse rounded-card border border-border bg-surface-raised" />
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify the project compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Run lint**

Run: `npm run lint`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add app/browse/page.tsx
git commit -m "feat: add Browse page with category filter and points sort"
```

---

## Task 15: Wire up navigation

**Files:**
- Modify: `components/Nav.tsx`

**Interfaces:**
- No new interfaces — purely wires existing routes (Task 13, Task 14) into the nav bar.

- [ ] **Step 1: Add the two new links**

In `components/Nav.tsx`, replace the `LINKS` array (lines 8-11):

```ts
const LINKS = [
  { href: "/", label: "Quest" },
  { href: "/browse", label: "Browse" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/teams", label: "Teams" },
];
```

- [ ] **Step 2: Verify the project compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/Nav.tsx
git commit -m "feat: add Browse and Teams links to nav"
```

---

## Task 16: End-to-end verification

**Files:** none (verification only; fix forward in the touched files above if something fails)

- [ ] **Step 1: Run the full automated check suite**

```bash
npx tsc --noEmit
npm run lint
npx vitest run
```

Expected: all three clean/passing.

- [ ] **Step 2: Start the dev server**

```bash
npm run dev
```

- [ ] **Step 3: Drive the app in-browser and verify, in order:**

1. **Home** — reload a few times; confirm the served quest is never one of today's 3 daily or 1 weekly exclusive (cross-check against what Browse shows as exclusive in step 5). Complete it, confirm the points pill updates and a new regular quest crossfades in. Skip works too.
2. **Browse — filters** — click through each category chip; the grid narrows to only that category (or shows "All" quests when All is selected).
3. **Browse — sort** — toggle the points sort button; order reverses.
4. **Browse — daily exclusive** — find a card with the "Today" badge, complete it; it flips to a disabled "Completed today" state and the points pill jumps by the 1.5x-bonus amount. Reload the page — it's still locked.
5. **Browse — weekly exclusive** — same check for the "This Week" badge, confirm "Completed this week" and the 3x bonus.
6. **Browse — regular quest** — complete one from the unbadged (regular) set; confirm it stays completable again afterward (no lock), matching existing unlimited-repeat behavior.
7. **Teams** — pick a team, confirm its row in the leaderboard below jumps by your current total points and is highlighted. Switch to a different team; confirm the old team's total drops back to its base and the new one gains it.
8. **Nav** — confirm all 4 links (Quest / Browse / Leaderboard / Teams) navigate correctly, and the points pill in the nav still reflects only your individual total (not a team total) throughout.
9. **Reduced motion spot-check** — with OS/browser "reduce motion" enabled, reload Home and Browse; confirm animations collapse (this logic is untouched, just confirming no regression).

- [ ] **Step 4: Fix forward**

If any check in Step 3 fails, fix it in the relevant file from Tasks 1-15 and re-run the specific check. Do not add new files for fixes — patch the existing ones.

- [ ] **Step 5: Final commit (only if fixes were needed)**

```bash
git add -A
git commit -m "fix: address issues found in end-to-end verification"
```
