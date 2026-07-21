# Teams Expansion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Teams from a static picker+leaderboard into a social space: user-created teams, fake teammates with time-based simulated point contributions, a rotating team-exclusive quest, and a chat panel blending real messages with simulated teammate activity — all client-side, no backend.

**Architecture:** Extends the existing `lib/` (pure logic) + `hooks/` (localStorage-backed state) + `components/` layering. Presets stay a code constant (`TEAMS`); custom teams and team rosters live in new localStorage keys, joined together by a pure `getAllTeams()` function. Simulated teammate contributions and chat activity are pure functions of stored timestamps/ids — computed live on every render via seeded randomness, never stored, so there's no background job and no unbounded storage growth.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind v4, Vitest.

## Global Constraints

- No new colors: everything uses the existing cyan (`accent`) / magenta (`exclusive`) / category tokens and the retro-arcade chrome (`border-4 border-border`, `font-pixel` labels, `font-mono tabular-nums` for points, hard-shadow buttons).
- Custom teams **coexist** with the 4 presets (`Comets`/`Otters`/`Foxes`/`Owls`) — presets are never removed or migrated out of code.
- Fake-teammate chat activity is **regenerated on every read, never persisted** — capped at 5 entries per member so it can't grow unbounded.
- `lib/storage.ts` load/save functions and hooks are not unit-tested, matching this codebase's existing convention (only pure logic in `lib/` that doesn't touch `window`/`localStorage` gets Vitest coverage — see `lib/completions.test.ts`, `lib/quests.test.ts`, `lib/teamLeaderboard.test.ts`, `lib/seededRandom.test.ts` for the pattern to follow).
- Run `npx tsc --noEmit` after every task; the codebase has zero existing TS errors and must stay that way.

---

### Task 1: Data model

**Files:**
- Modify: `lib/types.ts`

**Interfaces:**
- Produces: `TeamMember`, `ChatMessage` types; `Team.isCustom: boolean`, `Team.members: TeamMember[]`; `QuestTier` gains `"team"`. Every later task in this plan depends on these.

- [ ] **Step 1: Update `lib/types.ts`**

Replace the file's `QuestTier` and `Team` declarations, and add `TeamMember`/`ChatMessage`, so the full file reads:

```ts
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
  avatar: string;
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
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: One error in `lib/teams.ts` — the `TEAMS` array's object literals are missing `isCustom`/`members`, which `Team` now requires. This is expected and gets fixed in Task 4. Confirm there are no *other* unrelated errors.

- [ ] **Step 3: Commit**

```bash
git add lib/types.ts
git commit -m "feat: add TeamMember/ChatMessage types and team quest tier"
```

---

### Task 2: `seededFloat` helper

**Files:**
- Modify: `lib/seededRandom.ts`
- Test: `lib/seededRandom.test.ts`

**Interfaces:**
- Consumes: nothing new (uses the file's existing private `hashStringToInt`/`mulberry32`).
- Produces: `seededFloat(seed: string, min: number, max: number): number` — deterministic float in `[min, max)` for a given seed. Used by Tasks 5 and 8.

- [ ] **Step 1: Write the failing tests**

Append to `lib/seededRandom.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { pickN, seededFloat } from "./seededRandom";

// ... existing pickN describe block stays above, unchanged ...

describe("seededFloat", () => {
  it("returns a value within [min, max) for a given seed", () => {
    const value = seededFloat("seed-a", 10, 20);
    expect(value).toBeGreaterThanOrEqual(10);
    expect(value).toBeLessThan(20);
  });

  it("is deterministic for the same seed", () => {
    const first = seededFloat("seed-a", 10, 20);
    const second = seededFloat("seed-a", 10, 20);
    expect(second).toBe(first);
  });

  it("differs across different seeds", () => {
    const a = seededFloat("seed-a", 10, 20);
    const b = seededFloat("seed-b", 10, 20);
    expect(a).not.toBe(b);
  });

  it("matches the known value for seed-a scaled to [10, 20)", () => {
    expect(seededFloat("seed-a", 10, 20)).toBeCloseTo(14.480190398171544, 10);
  });
});
```

Note: only add the new `import` name (`seededFloat`) to the existing `import { pickN } from "./seededRandom";` line at the top of the file — don't duplicate the import statement.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/seededRandom.test.ts`
Expected: FAIL with "seededFloat is not a function" or similar export error.

- [ ] **Step 3: Implement `seededFloat`**

Append to `lib/seededRandom.ts` (after the existing `pickN` function):

```ts
export function seededFloat(seed: string, min: number, max: number): number {
  const random = mulberry32(hashStringToInt(seed));
  return min + random() * (max - min);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/seededRandom.test.ts`
Expected: PASS, all tests including the pre-existing `pickN` ones.

- [ ] **Step 5: Commit**

```bash
git add lib/seededRandom.ts lib/seededRandom.test.ts
git commit -m "feat: add seededFloat for deterministic seeded ranges"
```

---

### Task 3: Storage — custom teams, team members, chat

**Files:**
- Modify: `lib/storage.ts`

**Interfaces:**
- Consumes: `Team`, `TeamMember`, `ChatMessage` from `lib/types.ts` (Task 1).
- Produces: `loadCustomTeams()/saveCustomTeams(teams)`, `loadTeamMembers()/saveTeamMembers(map)`, `loadChatMessages()/saveChatMessages(map)`, plus their `*_KEY`/`*_CHANGED_EVENT` constants. Consumed by Tasks 9, 10, 11.

- [ ] **Step 1: Update `lib/storage.ts`**

Replace the file's contents in full:

```ts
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
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: The same single pre-existing error from Task 1 (fixed in Task 4). No new errors from this file.

- [ ] **Step 3: Commit**

```bash
git add lib/storage.ts
git commit -m "feat: add localStorage read/write for custom teams, rosters, and chat"
```

---

### Task 4: `lib/teams.ts` — presets + `getAllTeams`

**Files:**
- Modify: `lib/teams.ts`
- Test: `lib/teams.test.ts` (new)

**Interfaces:**
- Consumes: `Team`, `TeamMember` from `lib/types.ts`.
- Produces: `getAllTeams(customTeams: Team[], memberMap: Record<string, TeamMember[]>): Team[]`. Consumed by Task 6 and `app/teams/page.tsx` (Task 16).

- [ ] **Step 1: Write the failing tests**

Create `lib/teams.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getAllTeams, TEAMS } from "./teams";
import { Team, TeamMember } from "./types";

describe("getAllTeams", () => {
  it("returns the 4 presets with empty members when there are no custom teams or members", () => {
    const teams = getAllTeams([], {});
    expect(teams).toHaveLength(4);
    expect(teams.every((t) => t.members.length === 0)).toBe(true);
    expect(teams.every((t) => t.isCustom === false)).toBe(true);
  });

  it("appends custom teams", () => {
    const custom: Team = {
      id: "team-custom-1",
      name: "Rockets",
      emoji: "🚀",
      basePoints: 0,
      isCustom: true,
      members: [],
    };
    const teams = getAllTeams([custom], {});
    expect(teams).toHaveLength(TEAMS.length + 1);
    expect(teams.find((t) => t.id === "team-custom-1")?.isCustom).toBe(true);
  });

  it("joins member-map entries onto the matching team only", () => {
    const member: TeamMember = {
      id: "member-1",
      name: "Jamie",
      emoji: "🦦",
      initialPoints: 20,
      pointsPerHour: 1,
      joinedAt: "2026-07-20T00:00:00.000Z",
    };
    const teams = getAllTeams([], { "team-otters": [member] });
    const otters = teams.find((t) => t.id === "team-otters")!;
    const comets = teams.find((t) => t.id === "team-comets")!;
    expect(otters.members).toEqual([member]);
    expect(comets.members).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/teams.test.ts`
Expected: FAIL — `getAllTeams` is not exported, and `TEAMS` entries don't have `isCustom`/`members` yet.

- [ ] **Step 3: Update `lib/teams.ts`**

Replace the file's contents in full:

```ts
import { Team, TeamMember } from "./types";

export const TEAMS: Team[] = [
  { id: "team-comets", name: "Comets", emoji: "☄️", basePoints: 210, isCustom: false, members: [] },
  { id: "team-otters", name: "Otters", emoji: "🦦", basePoints: 165, isCustom: false, members: [] },
  { id: "team-foxes", name: "Foxes", emoji: "🦊", basePoints: 130, isCustom: false, members: [] },
  { id: "team-owls", name: "Owls", emoji: "🦉", basePoints: 95, isCustom: false, members: [] },
];

export const DEFAULT_TEAM_ID = TEAMS[0].id;

export function getAllTeams(
  customTeams: Team[],
  memberMap: Record<string, TeamMember[]>
): Team[] {
  const withMembers = (team: Team): Team => ({
    ...team,
    members: memberMap[team.id] ?? [],
  });
  return [...TEAMS.map(withMembers), ...customTeams.map(withMembers)];
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/teams.test.ts`
Expected: PASS.

- [ ] **Step 5: Verify full type-check**

Run: `npx tsc --noEmit`
Expected: No errors anywhere — this brings the project back to a clean baseline until Task 6 changes `getTeamLeaderboard`'s signature.

- [ ] **Step 6: Commit**

```bash
git add lib/teams.ts lib/teams.test.ts
git commit -m "feat: add isCustom/members to teams and getAllTeams merge helper"
```

---

### Task 5: `lib/teamMembers.ts` — seeded member creation and contribution

**Files:**
- Create: `lib/teamMembers.ts`
- Test: `lib/teamMembers.test.ts`

**Interfaces:**
- Consumes: `seededFloat` from `lib/seededRandom.ts` (Task 2); `TeamMember` from `lib/types.ts`.
- Produces: `createTeamMember(id, name, emoji, joinedAt): TeamMember`, `memberContribution(member, now): number`. Consumed by `hooks/useTeamMembers.ts` (Task 10) and `components/TeamRoster.tsx` (Task 14).

- [ ] **Step 1: Write the failing tests**

Create `lib/teamMembers.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createTeamMember, memberContribution } from "./teamMembers";

describe("createTeamMember", () => {
  it("seeds deterministic initialPoints and pointsPerHour from the id", () => {
    const member = createTeamMember("member-test-1", "Jamie", "🦦", "2026-07-21T02:00:00.000Z");
    expect(member.initialPoints).toBe(23);
    expect(member.pointsPerHour).toBeCloseTo(3.1788730376865715, 10);
  });

  it("is deterministic for the same id", () => {
    const a = createTeamMember("member-test-1", "Jamie", "🦦", "2026-07-21T02:00:00.000Z");
    const b = createTeamMember("member-test-1", "Jamie", "🦦", "2026-07-21T02:00:00.000Z");
    expect(a).toEqual(b);
  });

  it("differs across different ids", () => {
    const a = createTeamMember("member-test-1", "Jamie", "🦦", "2026-07-21T02:00:00.000Z");
    const b = createTeamMember("member-test-2", "Sam", "🦊", "2026-07-21T02:00:00.000Z");
    expect(a.initialPoints).not.toBe(b.initialPoints);
  });
});

describe("memberContribution", () => {
  const member = createTeamMember("member-test-1", "Jamie", "🦦", "2026-07-21T02:00:00.000Z");

  it("equals initialPoints at zero elapsed time", () => {
    expect(memberContribution(member, new Date("2026-07-21T02:00:00.000Z"))).toBe(23);
  });

  it("grows with elapsed hours", () => {
    expect(memberContribution(member, new Date("2026-07-21T12:00:00.000Z"))).toBe(55);
  });

  it("grows further over more elapsed hours", () => {
    expect(memberContribution(member, new Date("2026-07-25T06:00:00.000Z"))).toBe(341);
  });

  it("never goes negative even if 'now' is before joinedAt", () => {
    expect(memberContribution(member, new Date("2026-07-20T00:00:00.000Z"))).toBe(23);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/teamMembers.test.ts`
Expected: FAIL — `lib/teamMembers.ts` doesn't exist yet.

- [ ] **Step 3: Implement `lib/teamMembers.ts`**

```ts
import { TeamMember } from "./types";
import { seededFloat } from "./seededRandom";

const MIN_INITIAL_POINTS = 15;
const MAX_INITIAL_POINTS = 60;
const MIN_POINTS_PER_HOUR = 0.5;
const MAX_POINTS_PER_HOUR = 4;

export function createTeamMember(
  id: string,
  name: string,
  emoji: string,
  joinedAt: string
): TeamMember {
  return {
    id,
    name,
    emoji,
    initialPoints: Math.round(
      seededFloat(`${id}:initial`, MIN_INITIAL_POINTS, MAX_INITIAL_POINTS)
    ),
    pointsPerHour: seededFloat(`${id}:rate`, MIN_POINTS_PER_HOUR, MAX_POINTS_PER_HOUR),
    joinedAt,
  };
}

export function memberContribution(member: TeamMember, now: Date): number {
  const hoursElapsed =
    (now.getTime() - new Date(member.joinedAt).getTime()) / (60 * 60 * 1000);
  return Math.round(member.initialPoints + member.pointsPerHour * Math.max(0, hoursElapsed));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/teamMembers.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/teamMembers.ts lib/teamMembers.test.ts
git commit -m "feat: add seeded teammate creation and time-based contribution"
```

---

### Task 6: `lib/teamLeaderboard.ts` — fold in member contributions

**Files:**
- Modify: `lib/teamLeaderboard.ts`
- Modify (rewrite): `lib/teamLeaderboard.test.ts`

**Interfaces:**
- Consumes: `Team` from `lib/types.ts`; `memberContribution` from `lib/teamMembers.ts` (Task 5).
- Produces: `getTeamLeaderboard(teams: Team[], currentTeamId: string, yourPoints: number, now: Date): TeamStanding[]` — signature change from the current `(currentTeamId, yourPoints)`. Consumed by `app/teams/page.tsx` (Task 16).

- [ ] **Step 1: Rewrite the failing tests**

Replace `lib/teamLeaderboard.test.ts` in full:

```ts
import { describe, expect, it } from "vitest";
import { getTeamLeaderboard } from "./teamLeaderboard";
import { getAllTeams } from "./teams";
import { Team, TeamMember } from "./types";

const NOW = new Date("2026-07-21T12:00:00.000Z");

const OTTERS_MEMBER: TeamMember = {
  id: "member-test-1",
  name: "Jamie",
  emoji: "🦦",
  initialPoints: 23,
  pointsPerHour: 3.1788730376865715,
  joinedAt: "2026-07-21T02:00:00.000Z", // 10h before NOW -> contribution 55
};

describe("getTeamLeaderboard", () => {
  it("adds the current team's points, base, and member contributions", () => {
    const teams = getAllTeams([], { "team-otters": [OTTERS_MEMBER] });
    const standings = getTeamLeaderboard(teams, "team-otters", 50, NOW);
    const otters = standings.find((t) => t.id === "team-otters")!;
    expect(otters.totalPoints).toBe(270); // 165 base + 55 member + 50 yours
    expect(otters.isCurrentTeam).toBe(true);
  });

  it("leaves other teams at their base points when they have no members", () => {
    const teams = getAllTeams([], { "team-otters": [OTTERS_MEMBER] });
    const standings = getTeamLeaderboard(teams, "team-otters", 50, NOW);
    const comets = standings.find((t) => t.id === "team-comets")!;
    expect(comets.totalPoints).toBe(210);
    expect(comets.isCurrentTeam).toBe(false);
  });

  it("sorts by total points descending", () => {
    const teams = getAllTeams([], { "team-otters": [OTTERS_MEMBER] });
    const standings = getTeamLeaderboard(teams, "team-otters", 50, NOW);
    expect(standings.map((t) => t.id)).toEqual([
      "team-otters",
      "team-comets",
      "team-foxes",
      "team-owls",
    ]);
  });

  it("returns every team even with zero contribution", () => {
    const teams = getAllTeams([], {});
    const standings = getTeamLeaderboard(teams, "team-owls", 0, NOW);
    expect(standings).toHaveLength(4);
  });

  it("includes custom teams in the standings", () => {
    const custom: Team = {
      id: "team-custom-1",
      name: "Rockets",
      emoji: "🚀",
      basePoints: 0,
      isCustom: true,
      members: [],
    };
    const teams = getAllTeams([custom], {});
    const standings = getTeamLeaderboard(teams, "team-otters", 0, NOW);
    expect(standings.map((t) => t.id)).toContain("team-custom-1");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/teamLeaderboard.test.ts`
Expected: FAIL — `getTeamLeaderboard` still has the old 2-argument signature.

- [ ] **Step 3: Update `lib/teamLeaderboard.ts`**

Replace the file's contents in full:

```ts
import { Team } from "./types";
import { memberContribution } from "./teamMembers";

export interface TeamStanding extends Team {
  totalPoints: number;
  isCurrentTeam: boolean;
}

export function getTeamLeaderboard(
  teams: Team[],
  currentTeamId: string,
  yourPoints: number,
  now: Date
): TeamStanding[] {
  return teams
    .map((team) => {
      const membersTotal = team.members.reduce(
        (sum, member) => sum + memberContribution(member, now),
        0
      );
      const isCurrentTeam = team.id === currentTeamId;
      return {
        ...team,
        totalPoints: team.basePoints + membersTotal + (isCurrentTeam ? yourPoints : 0),
        isCurrentTeam,
      };
    })
    .sort((a, b) => b.totalPoints - a.totalPoints);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/teamLeaderboard.test.ts`
Expected: PASS.

- [ ] **Step 5: Verify full type-check**

Run: `npx tsc --noEmit`
Expected: A new error in `app/teams/page.tsx` (still calling the old 2-arg signature) — fixed in Task 16. No other errors.

- [ ] **Step 6: Commit**

```bash
git add lib/teamLeaderboard.ts lib/teamLeaderboard.test.ts
git commit -m "feat: fold member contributions into team leaderboard totals"
```

---

### Task 7: `lib/quests.ts` — team-exclusive quest tier

**Files:**
- Modify: `lib/quests.ts`
- Modify (append): `lib/quests.test.ts`

**Interfaces:**
- Consumes: `pickN` from `lib/seededRandom.ts` (existing import).
- Produces: `TEAM_BONUS_MULTIPLIER`, `getTeamExclusiveQuest(teamId: string, date: Date): Quest`; `awardedPointsFor` gains a `"team"` branch. Consumed by `app/teams/page.tsx` (Task 16).

- [ ] **Step 1: Write the failing tests**

Append to `lib/quests.test.ts` (add `getTeamExclusiveQuest` and `TEAM_BONUS_MULTIPLIER` to the existing top-of-file import list, then add these new `describe` blocks at the end of the file):

```ts
describe("getTeamExclusiveQuest", () => {
  it("picks adventure-1 for team-otters on 2026-07-20", () => {
    const date = new Date(2026, 6, 20);
    expect(getTeamExclusiveQuest("team-otters", date).id).toBe("adventure-1");
  });

  it("picks a different quest for a different team on the same day", () => {
    const date = new Date(2026, 6, 20);
    expect(getTeamExclusiveQuest("team-foxes", date).id).toBe("learning-4");
  });

  it("never matches that day's daily or weekly exclusives", () => {
    const date = new Date(2026, 6, 20);
    const dailyIds = getDailyExclusiveQuests(date).map((q) => q.id);
    const weeklyId = getWeeklyExclusiveQuest(date).id;
    const teamQuestId = getTeamExclusiveQuest("team-otters", date).id;
    expect(dailyIds).not.toContain(teamQuestId);
    expect(teamQuestId).not.toBe(weeklyId);
  });
});

describe("awardedPointsFor team tier", () => {
  it("applies the 2x team bonus, rounded", () => {
    const easyQuest = QUESTS.find((q) => q.id === "travel-1")!;
    expect(awardedPointsFor(easyQuest, "team")).toBe(20);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/quests.test.ts`
Expected: FAIL — `getTeamExclusiveQuest`/`TEAM_BONUS_MULTIPLIER` not exported.

- [ ] **Step 3: Update `lib/quests.ts`**

In `lib/quests.ts`, change these three spots (leave everything else in the file untouched):

Add the new constant next to the existing bonus multipliers:

```ts
export const DAILY_BONUS_MULTIPLIER = 1.5;
export const WEEKLY_BONUS_MULTIPLIER = 3;
export const TEAM_BONUS_MULTIPLIER = 2;
```

Add the new function after `getRegularPool`:

```ts
export function getTeamExclusiveQuest(teamId: string, date: Date): Quest {
  const pool = getRegularPool(date);
  return pickN(pool, 1, `team:${teamId}:${getDateKey(date)}`)[0];
}
```

Update `awardedPointsFor`:

```ts
export function awardedPointsFor(quest: Quest, tier: QuestTier): number {
  if (tier === "daily") return Math.round(quest.points * DAILY_BONUS_MULTIPLIER);
  if (tier === "weekly") return Math.round(quest.points * WEEKLY_BONUS_MULTIPLIER);
  if (tier === "team") return Math.round(quest.points * TEAM_BONUS_MULTIPLIER);
  return quest.points;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/quests.test.ts`
Expected: PASS, all tests including pre-existing ones.

- [ ] **Step 5: Commit**

```bash
git add lib/quests.ts lib/quests.test.ts
git commit -m "feat: add team-exclusive quest tier with 2x bonus"
```

---

### Task 8: `lib/chat.ts` — synthetic activity and combined feed

**Files:**
- Create: `lib/chat.ts`
- Test: `lib/chat.test.ts`

**Interfaces:**
- Consumes: `seededFloat` from `lib/seededRandom.ts`; `ChatMessage`, `TeamMember` from `lib/types.ts`.
- Produces: `ChatFeedEntry` type, `getSyntheticActivity(member, now): ChatFeedEntry[]`, `getChatFeed(messages, members, now): ChatFeedEntry[]`. Consumed by `hooks/useChat.ts` is NOT needed (feed is computed in the page); consumed directly by `app/teams/page.tsx` (Task 16) and `components/TeamChat.tsx` (Task 15) via its exported type.

- [ ] **Step 1: Write the failing tests**

Create `lib/chat.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getChatFeed, getSyntheticActivity } from "./chat";
import { ChatMessage, TeamMember } from "./types";

const MEMBER: TeamMember = {
  id: "member-test-1",
  name: "Jamie",
  emoji: "🦦",
  initialPoints: 23,
  pointsPerHour: 3.1788730376865715,
  joinedAt: "2026-07-20T00:00:00.000Z",
};
const NOW = new Date("2026-07-21T12:00:00.000Z"); // 36h elapsed -> 5 entries (capped)

describe("getSyntheticActivity", () => {
  it("caps at 5 entries regardless of elapsed time", () => {
    const entries = getSyntheticActivity(MEMBER, NOW);
    expect(entries).toHaveLength(5);
  });

  it("produces the known first entry for this member/now pair", () => {
    const entries = getSyntheticActivity(MEMBER, NOW);
    expect(entries[0]).toEqual({
      id: "member-test-1:activity:0",
      author: "Jamie",
      text: "Jamie knocked out a quest (+13 pts)",
      sentAt: "2026-07-21T07:30:01.113Z",
    });
  });

  it("is deterministic across repeated calls", () => {
    const first = getSyntheticActivity(MEMBER, NOW);
    const second = getSyntheticActivity(MEMBER, NOW);
    expect(second).toEqual(first);
  });

  it("produces no entries when the member just joined", () => {
    const justJoined: TeamMember = { ...MEMBER, joinedAt: NOW.toISOString() };
    expect(getSyntheticActivity(justJoined, NOW)).toHaveLength(0);
  });
});

describe("getChatFeed", () => {
  it("combines real messages and synthetic activity, sorted by time", () => {
    const messages: ChatMessage[] = [
      { id: "chat-1", teamId: "team-otters", text: "hi team", sentAt: "2026-07-20T12:00:00.000Z" },
    ];
    const feed = getChatFeed(messages, [MEMBER], NOW);
    expect(feed).toHaveLength(6); // 1 real + 5 synthetic
    expect(feed.find((e) => e.id === "chat-1")).toEqual({
      id: "chat-1",
      author: "You",
      text: "hi team",
      sentAt: "2026-07-20T12:00:00.000Z",
    });
    const sortedTimes = feed.map((e) => new Date(e.sentAt).getTime());
    expect(sortedTimes).toEqual([...sortedTimes].sort((a, b) => a - b));
  });

  it("returns only real messages when there are no members", () => {
    const messages: ChatMessage[] = [
      { id: "chat-1", teamId: "team-otters", text: "hi team", sentAt: "2026-07-20T12:00:00.000Z" },
    ];
    expect(getChatFeed(messages, [], NOW)).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/chat.test.ts`
Expected: FAIL — `lib/chat.ts` doesn't exist yet.

- [ ] **Step 3: Implement `lib/chat.ts`**

```ts
import { ChatMessage, TeamMember } from "./types";
import { seededFloat } from "./seededRandom";

export interface ChatFeedEntry {
  id: string;
  author: string;
  text: string;
  sentAt: string;
}

const ACTIVITY_VERBS = [
  "completed a quest",
  "crushed a quest",
  "knocked out a quest",
  "finished a quest",
  "wrapped up a quest",
];

const MAX_ACTIVITY_ENTRIES = 5;
const ACTIVITY_INTERVAL_MS = 6 * 60 * 60 * 1000;

export function getSyntheticActivity(member: TeamMember, now: Date): ChatFeedEntry[] {
  const joinedMs = new Date(member.joinedAt).getTime();
  const elapsedMs = Math.max(0, now.getTime() - joinedMs);
  const count = Math.min(MAX_ACTIVITY_ENTRIES, Math.floor(elapsedMs / ACTIVITY_INTERVAL_MS));

  const entries: ChatFeedEntry[] = [];
  for (let i = 0; i < count; i++) {
    const seed = `${member.id}:activity:${i}`;
    const offsetRatio = seededFloat(`${seed}:offset`, 0, 1);
    const verbIndex = Math.floor(seededFloat(`${seed}:verb`, 0, ACTIVITY_VERBS.length));
    const points = Math.round(seededFloat(`${seed}:points`, 8, 35));
    entries.push({
      id: seed,
      author: member.name,
      text: `${member.name} ${ACTIVITY_VERBS[verbIndex]} (+${points} pts)`,
      sentAt: new Date(joinedMs + offsetRatio * elapsedMs).toISOString(),
    });
  }
  return entries;
}

export function getChatFeed(
  messages: ChatMessage[],
  members: TeamMember[],
  now: Date
): ChatFeedEntry[] {
  const real: ChatFeedEntry[] = messages.map((m) => ({
    id: m.id,
    author: "You",
    text: m.text,
    sentAt: m.sentAt,
  }));
  const synthetic = members.flatMap((member) => getSyntheticActivity(member, now));
  return [...real, ...synthetic].sort(
    (a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime()
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/chat.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/chat.ts lib/chat.test.ts
git commit -m "feat: add deterministic synthetic teammate chat activity"
```

---

### Task 9: `hooks/useCustomTeams.ts`

**Files:**
- Create: `hooks/useCustomTeams.ts`

**Interfaces:**
- Consumes: `loadCustomTeams`, `saveCustomTeams`, `CUSTOM_TEAMS_KEY`, `CUSTOM_TEAMS_CHANGED_EVENT`, `loadTeamMembers`, `saveTeamMembers`, `loadChatMessages`, `saveChatMessages` from `lib/storage.ts` (Task 3).
- Produces: `useCustomTeams(): { customTeams: Team[]; createTeam(name, emoji): string; deleteTeam(id): void; loaded: boolean }`. Consumed by `app/teams/page.tsx` (Task 16).

No test — hooks in this codebase aren't unit-tested (same as `useTeam`, `useTheme`, `usePoints`); verified via the manual dev-server pass in Task 17.

- [ ] **Step 1: Implement `hooks/useCustomTeams.ts`**

```ts
"use client";

import { useCallback, useEffect, useState } from "react";
import { Team } from "@/lib/types";
import {
  loadCustomTeams,
  saveCustomTeams,
  CUSTOM_TEAMS_KEY,
  CUSTOM_TEAMS_CHANGED_EVENT,
  loadTeamMembers,
  saveTeamMembers,
  loadChatMessages,
  saveChatMessages,
} from "@/lib/storage";

export function useCustomTeams() {
  const [customTeams, setCustomTeams] = useState<Team[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // localStorage is unavailable during SSR, so the real value can only be read client-side.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCustomTeams(loadCustomTeams());
    setLoaded(true);

    function refresh() {
      setCustomTeams(loadCustomTeams());
    }
    function onStorage(e: StorageEvent) {
      if (e.key === CUSTOM_TEAMS_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(CUSTOM_TEAMS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CUSTOM_TEAMS_CHANGED_EVENT, refresh);
    };
  }, []);

  const createTeam = useCallback(
    (name: string, emoji: string) => {
      const id = `team-${crypto.randomUUID()}`;
      // members always [] here; real roster data lives in the team-members store
      // and is joined in via getAllTeams().
      const next = [
        ...customTeams,
        { id, name, emoji, basePoints: 0, isCustom: true, members: [] },
      ];
      saveCustomTeams(next);
      setCustomTeams(next);
      return id;
    },
    [customTeams]
  );

  const deleteTeam = useCallback(
    (id: string) => {
      const next = customTeams.filter((t) => t.id !== id);
      saveCustomTeams(next);
      setCustomTeams(next);

      const memberMap = { ...loadTeamMembers() };
      if (memberMap[id]) {
        delete memberMap[id];
        saveTeamMembers(memberMap);
      }

      const chatMap = { ...loadChatMessages() };
      if (chatMap[id]) {
        delete chatMap[id];
        saveChatMessages(chatMap);
      }
    },
    [customTeams]
  );

  return { customTeams, createTeam, deleteTeam, loaded };
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: No new errors from this file.

- [ ] **Step 3: Commit**

```bash
git add hooks/useCustomTeams.ts
git commit -m "feat: add useCustomTeams hook for creating/deleting custom teams"
```

---

### Task 10: `hooks/useTeamMembers.ts`

**Files:**
- Create: `hooks/useTeamMembers.ts`

**Interfaces:**
- Consumes: `loadTeamMembers`, `saveTeamMembers`, `TEAM_MEMBERS_KEY`, `TEAM_MEMBERS_CHANGED_EVENT` from `lib/storage.ts` (Task 3); `createTeamMember` from `lib/teamMembers.ts` (Task 5).
- Produces: `useTeamMembers(): { memberMap: Record<string, TeamMember[]>; addMember(teamId, name, emoji): void; loaded: boolean }`. Consumed by `app/teams/page.tsx` (Task 16).

- [ ] **Step 1: Implement `hooks/useTeamMembers.ts`**

```ts
"use client";

import { useCallback, useEffect, useState } from "react";
import { TeamMember } from "@/lib/types";
import { createTeamMember } from "@/lib/teamMembers";
import {
  loadTeamMembers,
  saveTeamMembers,
  TEAM_MEMBERS_KEY,
  TEAM_MEMBERS_CHANGED_EVENT,
} from "@/lib/storage";

export function useTeamMembers() {
  const [memberMap, setMemberMap] = useState<Record<string, TeamMember[]>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMemberMap(loadTeamMembers());
    setLoaded(true);

    function refresh() {
      setMemberMap(loadTeamMembers());
    }
    function onStorage(e: StorageEvent) {
      if (e.key === TEAM_MEMBERS_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(TEAM_MEMBERS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(TEAM_MEMBERS_CHANGED_EVENT, refresh);
    };
  }, []);

  const addMember = useCallback(
    (teamId: string, name: string, emoji: string) => {
      const id = `member-${crypto.randomUUID()}`;
      const member = createTeamMember(id, name, emoji, new Date().toISOString());
      const next = {
        ...memberMap,
        [teamId]: [...(memberMap[teamId] ?? []), member],
      };
      saveTeamMembers(next);
      setMemberMap(next);
    },
    [memberMap]
  );

  return { memberMap, addMember, loaded };
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: No new errors from this file.

- [ ] **Step 3: Commit**

```bash
git add hooks/useTeamMembers.ts
git commit -m "feat: add useTeamMembers hook for the roster store"
```

---

### Task 11: `hooks/useChat.ts`

**Files:**
- Create: `hooks/useChat.ts`

**Interfaces:**
- Consumes: `loadChatMessages`, `saveChatMessages`, `CHAT_KEY`, `CHAT_CHANGED_EVENT` from `lib/storage.ts` (Task 3).
- Produces: `useChat(teamId: string): { messages: ChatMessage[]; sendMessage(text): void; loaded: boolean }`. Consumed by `app/teams/page.tsx` (Task 16).

- [ ] **Step 1: Implement `hooks/useChat.ts`**

```ts
"use client";

import { useCallback, useEffect, useState } from "react";
import { ChatMessage } from "@/lib/types";
import {
  loadChatMessages,
  saveChatMessages,
  CHAT_KEY,
  CHAT_CHANGED_EVENT,
} from "@/lib/storage";

export function useChat(teamId: string) {
  const [chatMap, setChatMap] = useState<Record<string, ChatMessage[]>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChatMap(loadChatMessages());
    setLoaded(true);

    function refresh() {
      setChatMap(loadChatMessages());
    }
    function onStorage(e: StorageEvent) {
      if (e.key === CHAT_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(CHAT_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CHAT_CHANGED_EVENT, refresh);
    };
  }, []);

  const messages = chatMap[teamId] ?? [];

  const sendMessage = useCallback(
    (text: string) => {
      const message: ChatMessage = {
        id: `chat-${crypto.randomUUID()}`,
        teamId,
        text,
        sentAt: new Date().toISOString(),
      };
      const next = { ...chatMap, [teamId]: [...messages, message] };
      saveChatMessages(next);
      setChatMap(next);
    },
    [chatMap, messages, teamId]
  );

  return { messages, sendMessage, loaded };
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: No new errors from this file.

- [ ] **Step 3: Commit**

```bash
git add hooks/useChat.ts
git commit -m "feat: add useChat hook for per-team message persistence"
```

---

### Task 12: `components/QuestCard.tsx` — team tier labels

**Files:**
- Modify: `components/QuestCard.tsx`

**Interfaces:**
- Consumes: nothing new (existing `QuestTier` now includes `"team"` from Task 1; `isExclusive = tier !== "regular"` already covers it with zero code change).
- Produces: visible "Team" tier label. Consumed by `app/teams/page.tsx` (Task 16).

- [ ] **Step 1: Update the label maps**

In `components/QuestCard.tsx`, change:

```ts
const TIER_LABEL: Partial<Record<QuestTier, string>> = {
  daily: "Today",
  weekly: "This Week",
};

const LOCKED_LABEL: Partial<Record<QuestTier, string>> = {
  daily: "Completed today",
  weekly: "Completed this week",
};
```

to:

```ts
const TIER_LABEL: Partial<Record<QuestTier, string>> = {
  daily: "Today",
  weekly: "This Week",
  team: "Team",
};

const LOCKED_LABEL: Partial<Record<QuestTier, string>> = {
  daily: "Completed today",
  weekly: "Completed this week",
  team: "Completed today for the team",
};
```

Nothing else in the file changes — `isExclusive`, the magenta styling, and the shake-animation branch already key off `tier !== "regular"`, so `"team"` automatically gets the same exclusive-tier treatment.

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add components/QuestCard.tsx
git commit -m "feat: add team tier label to QuestCard"
```

---

### Task 13: `components/TeamPicker.tsx`

**Files:**
- Create: `components/TeamPicker.tsx`

**Interfaces:**
- Consumes: `Team` from `lib/types.ts`.
- Produces: `<TeamPicker teams={Team[]} currentTeamId={string} onSelect={(id) => void} onCreate={(name, emoji) => void} onDelete={(id) => void} />`. Consumed by `app/teams/page.tsx` (Task 16).

- [ ] **Step 1: Implement `components/TeamPicker.tsx`**

```tsx
"use client";

import { useState } from "react";
import { Team } from "@/lib/types";

interface TeamPickerProps {
  teams: Team[];
  currentTeamId: string;
  onSelect: (id: string) => void;
  onCreate: (name: string, emoji: string) => void;
  onDelete: (id: string) => void;
}

export default function TeamPicker({
  teams,
  currentTeamId,
  onSelect,
  onCreate,
  onDelete,
}: TeamPickerProps) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");

  function handleCreate() {
    const trimmedName = name.trim();
    const trimmedEmoji = emoji.trim();
    if (!trimmedName || !trimmedEmoji) return;
    onCreate(trimmedName, trimmedEmoji);
    setName("");
    setEmoji("");
    setCreating(false);
  }

  function handleDelete(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    if (window.confirm("Delete this team? Its roster and chat history will be lost.")) {
      onDelete(id);
    }
  }

  return (
    <div className="grid w-full max-w-md grid-cols-2 gap-3">
      {teams.map((team) => (
        <button
          key={team.id}
          onClick={() => onSelect(team.id)}
          className={`relative rounded-card border-4 p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
            team.id === currentTeamId
              ? "border-accent bg-accent-wash"
              : "border-border bg-surface-raised hover:bg-accent-wash"
          }`}
        >
          {team.isCustom ? (
            <span
              onClick={(e) => handleDelete(e, team.id)}
              role="button"
              tabIndex={0}
              aria-label={`Delete ${team.name}`}
              className="absolute right-2 top-2 border-2 border-border bg-surface px-1.5 py-0.5 text-xs font-bold text-ink-muted hover:text-ink"
            >
              ×
            </span>
          ) : null}
          <div className="text-xl">{team.emoji}</div>
          <div className="mt-1 text-sm font-semibold text-ink">{team.name}</div>
        </button>
      ))}

      {creating ? (
        <div className="col-span-2 flex flex-col gap-2 border-4 border-border bg-surface-raised p-4">
          <input
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            placeholder="Emoji"
            maxLength={4}
            className="border-2 border-border bg-surface px-2 py-1 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Team name"
            maxLength={24}
            className="border-2 border-border bg-surface px-2 py-1 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          <div className="flex gap-2">
            <button
              onClick={handleCreate}
              className="flex-1 border-2 border-border bg-accent px-3 py-1.5 text-sm font-semibold text-accent-content shadow-[3px_3px_0_var(--ink-950)] transition-transform duration-150 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
            >
              Create
            </button>
            <button
              onClick={() => setCreating(false)}
              className="flex-1 border-2 border-border bg-surface px-3 py-1.5 text-sm font-semibold text-ink shadow-[3px_3px_0_var(--ink-950)] transition-transform duration-150 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setCreating(true)}
          className="col-span-2 border-4 border-dashed border-border bg-surface px-4 py-3 text-sm font-semibold text-ink-muted hover:text-ink"
        >
          + Create team
        </button>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add components/TeamPicker.tsx
git commit -m "feat: add TeamPicker with create/delete for custom teams"
```

---

### Task 14: `components/TeamRoster.tsx`

**Files:**
- Create: `components/TeamRoster.tsx`

**Interfaces:**
- Consumes: `TeamMember` from `lib/types.ts`; `memberContribution` from `lib/teamMembers.ts` (Task 5).
- Produces: `<TeamRoster members={TeamMember[]} onAddMember={(name, emoji) => void} now={Date} />`. Consumed by `app/teams/page.tsx` (Task 16).

- [ ] **Step 1: Implement `components/TeamRoster.tsx`**

```tsx
"use client";

import { useState } from "react";
import { TeamMember } from "@/lib/types";
import { memberContribution } from "@/lib/teamMembers";

interface TeamRosterProps {
  members: TeamMember[];
  onAddMember: (name: string, emoji: string) => void;
  now: Date;
}

export default function TeamRoster({ members, onAddMember, now }: TeamRosterProps) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");

  function handleAdd() {
    const trimmedName = name.trim();
    const trimmedEmoji = emoji.trim();
    if (!trimmedName || !trimmedEmoji) return;
    onAddMember(trimmedName, trimmedEmoji);
    setName("");
    setEmoji("");
  }

  return (
    <div className="w-full max-w-md border-4 border-border bg-surface-raised p-4">
      <h2 className="font-pixel text-[11px] tracking-wide text-ink">Roster</h2>
      <ul className="mt-3 divide-y-2 divide-border">
        {members.map((member) => (
          <li key={member.id} className="flex items-center gap-3 py-2">
            <span className="text-xl">{member.emoji}</span>
            <span className="flex-1 text-sm font-semibold text-ink">{member.name}</span>
            <span className="font-mono text-sm font-bold tabular-nums text-accent">
              {memberContribution(member, now)} pts
            </span>
          </li>
        ))}
        {members.length === 0 ? (
          <li className="py-2 text-sm text-ink-muted">No teammates yet.</li>
        ) : null}
      </ul>

      <div className="mt-3 flex gap-2">
        <input
          value={emoji}
          onChange={(e) => setEmoji(e.target.value)}
          placeholder="Emoji"
          maxLength={4}
          className="w-20 border-2 border-border bg-surface px-2 py-1 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add a teammate"
          maxLength={24}
          className="flex-1 border-2 border-border bg-surface px-2 py-1 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        <button
          onClick={handleAdd}
          className="border-2 border-border bg-accent px-3 py-1.5 text-sm font-semibold text-accent-content shadow-[3px_3px_0_var(--ink-950)] transition-transform duration-150 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          Add
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add components/TeamRoster.tsx
git commit -m "feat: add TeamRoster with live member contribution display"
```

---

### Task 15: `components/TeamChat.tsx`

**Files:**
- Create: `components/TeamChat.tsx`

**Interfaces:**
- Consumes: `ChatFeedEntry` type from `lib/chat.ts` (Task 8).
- Produces: `<TeamChat feed={ChatFeedEntry[]} onSend={(text) => void} />`. Consumed by `app/teams/page.tsx` (Task 16).

- [ ] **Step 1: Implement `components/TeamChat.tsx`**

```tsx
"use client";

import { useState } from "react";
import { ChatFeedEntry } from "@/lib/chat";

interface TeamChatProps {
  feed: ChatFeedEntry[];
  onSend: (text: string) => void;
}

export default function TeamChat({ feed, onSend }: TeamChatProps) {
  const [text, setText] = useState("");

  function handleSend() {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setText("");
  }

  return (
    <div className="w-full max-w-md border-4 border-border bg-surface-raised p-4">
      <h2 className="font-pixel text-[11px] tracking-wide text-ink">Team chat</h2>
      <ul className="mt-3 flex max-h-64 flex-col gap-2 overflow-y-auto">
        {feed.map((entry) => (
          <li key={entry.id} className="text-sm text-ink">
            <span className="font-semibold text-accent">{entry.author}: </span>
            {entry.text}
          </li>
        ))}
        {feed.length === 0 ? (
          <li className="text-sm text-ink-muted">No messages yet.</li>
        ) : null}
      </ul>

      <div className="mt-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSend();
          }}
          placeholder="Say something to your team"
          maxLength={200}
          className="flex-1 border-2 border-border bg-surface px-2 py-1 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        <button
          onClick={handleSend}
          className="border-2 border-border bg-accent px-3 py-1.5 text-sm font-semibold text-accent-content shadow-[3px_3px_0_var(--ink-950)] transition-transform duration-150 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          Send
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add components/TeamChat.tsx
git commit -m "feat: add TeamChat combining real messages and activity feed"
```

---

### Task 16: `app/teams/page.tsx` — wire it all together

**Files:**
- Modify: `app/teams/page.tsx`

**Interfaces:**
- Consumes: `useTeam` (existing), `usePoints` (existing), `useCustomTeams` (Task 9), `useTeamMembers` (Task 10), `useChat` (Task 11), `getAllTeams`/`DEFAULT_TEAM_ID` (Task 4), `getTeamLeaderboard` (Task 6), `getTeamExclusiveQuest`/`awardedPointsFor`/`getDateKey` (Task 7), `isCompletedInPeriod` (existing), `getChatFeed` (Task 8), `TeamLeaderboardList` (existing), `TeamPicker` (Task 13), `TeamRoster` (Task 14), `TeamChat` (Task 15), `QuestCard` (existing, Task 12 label update).

- [ ] **Step 1: Replace `app/teams/page.tsx` in full**

```tsx
"use client";

import { useMemo, useState } from "react";
import { useTeam } from "@/hooks/useTeam";
import { usePoints } from "@/hooks/usePoints";
import { useCustomTeams } from "@/hooks/useCustomTeams";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { useChat } from "@/hooks/useChat";
import { getTeamLeaderboard } from "@/lib/teamLeaderboard";
import { getAllTeams, DEFAULT_TEAM_ID } from "@/lib/teams";
import { getTeamExclusiveQuest, awardedPointsFor, getDateKey } from "@/lib/quests";
import { isCompletedInPeriod } from "@/lib/completions";
import { getChatFeed } from "@/lib/chat";
import TeamLeaderboardList from "@/components/TeamLeaderboardList";
import TeamPicker from "@/components/TeamPicker";
import TeamRoster from "@/components/TeamRoster";
import TeamChat from "@/components/TeamChat";
import QuestCard from "@/components/QuestCard";

export default function TeamsPage() {
  const { teamId, selectTeam, loaded: teamLoaded } = useTeam();
  const { totalPoints, completions, addCompletion, loaded: pointsLoaded } = usePoints();
  const { customTeams, createTeam, deleteTeam, loaded: customTeamsLoaded } = useCustomTeams();
  const { memberMap, addMember, loaded: membersLoaded } = useTeamMembers();
  const { messages, sendMessage, loaded: chatLoaded } = useChat(teamId);
  const [justCompletedTeamQuest, setJustCompletedTeamQuest] = useState(false);

  const loaded = teamLoaded && pointsLoaded && customTeamsLoaded && membersLoaded && chatLoaded;
  const now = new Date();

  const allTeams = useMemo(
    () => getAllTeams(customTeams, memberMap),
    [customTeams, memberMap]
  );
  const standings = loaded ? getTeamLeaderboard(allTeams, teamId, totalPoints, now) : [];
  const currentTeam = allTeams.find((t) => t.id === teamId);
  const members = memberMap[teamId] ?? [];

  const teamQuest = useMemo(() => getTeamExclusiveQuest(teamId, now), [teamId]);
  const dateKey = getDateKey(now);
  const teamQuestLocked = isCompletedInPeriod(completions, teamQuest.id, "team", dateKey);
  const chatFeed = loaded ? getChatFeed(messages, members, now) : [];

  function handleCreateTeam(name: string, emoji: string) {
    const id = createTeam(name, emoji);
    selectTeam(id);
  }

  function handleDeleteTeam(id: string) {
    deleteTeam(id);
    if (teamId === id) {
      selectTeam(DEFAULT_TEAM_ID);
    }
  }

  function handleCompleteTeamQuest() {
    addCompletion(teamQuest, "team", dateKey);
    setJustCompletedTeamQuest(true);
    setTimeout(() => setJustCompletedTeamQuest(false), 1600);
  }

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="font-pixel text-base tracking-wide text-ink">Teams</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Pick a team. Your points count toward its total.
        </p>
      </div>

      <TeamPicker
        teams={allTeams}
        currentTeamId={teamId}
        onSelect={selectTeam}
        onCreate={handleCreateTeam}
        onDelete={handleDeleteTeam}
      />

      {loaded ? (
        <TeamLeaderboardList teams={standings} />
      ) : (
        <div className="h-48 w-full max-w-md animate-pulse rounded-card border-4 border-border bg-surface-raised" />
      )}

      {loaded && currentTeam ? (
        <>
          <QuestCard
            quest={teamQuest}
            tier="team"
            awardedPoints={awardedPointsFor(teamQuest, "team")}
            onComplete={handleCompleteTeamQuest}
            justCompleted={justCompletedTeamQuest}
            locked={teamQuestLocked}
            compact
          />

          <TeamRoster members={members} onAddMember={(name, emoji) => addMember(teamId, name, emoji)} now={now} />

          <TeamChat feed={chatFeed} onSend={sendMessage} />
        </>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 2: Verify full type-check**

Run: `npx tsc --noEmit`
Expected: No errors anywhere in the project.

- [ ] **Step 3: Commit**

```bash
git add app/teams/page.tsx
git commit -m "feat: wire team creation, roster, team quest, and chat into Teams page"
```

---

### Task 17: Full verification pass

**Files:** none (verification only)

- [ ] **Step 1: Run the full test suite**

Run: `npm test`
Expected: All test files pass, including the new/updated `lib/seededRandom.test.ts`, `lib/teams.test.ts`, `lib/teamMembers.test.ts`, `lib/teamLeaderboard.test.ts`, `lib/quests.test.ts`, `lib/chat.test.ts`.

- [ ] **Step 2: Run lint**

Run: `npm run lint`
Expected: No errors or warnings.

- [ ] **Step 3: Full type-check**

Run: `npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 4: Manual dev-server verification**

Run: `npm run dev`, then in-browser:
1. Go to `/teams`. Confirm the 4 presets render plus a "+ Create team" button.
2. Create a custom team ("Rockets", 🚀). Confirm it appears, auto-selects, and shows in the leaderboard list at its base total (0).
3. Add a fake teammate to the current team. Confirm a non-zero contribution appears immediately in the roster and the leaderboard total updates to match.
4. Complete the team quest card. Confirm it awards points to your personal total (check the Nav pill), locks for the rest of the day, and the team leaderboard total increases accordingly.
5. Send a chat message, reload the page, confirm it persists and teammate activity lines still appear alongside it.
6. Delete the custom team via its "×" button (confirm the native browser confirm dialog appears). Confirm selection falls back to the default preset team and the team disappears from the picker/leaderboard.
7. Toggle light/dark mode (Nav button) and confirm all new panels (picker, roster, team quest card, chat) render legibly in both, using only existing tokens — no new colors.

- [ ] **Step 5: Commit if any fixes were needed**

If manual verification surfaced any bugs, fix them and commit with a descriptive message before considering this plan complete.
