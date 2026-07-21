# Teams Expansion — Design

## Context

Teams currently does very little: 4 hardcoded teams (`lib/teams.ts`) with a fixed `basePoints` flavor number, a picker (`app/teams/page.tsx`), and a leaderboard (`TeamLeaderboardList.tsx`) where your personal points get added to whichever team you've selected. There's no way to create a team, no sense of who else is "on" a team, no team-specific content, and no history — just a live total.

The user wants Teams to feel like an actual social space: create your own teams, add friends to them, see a roster with contribution history, chat, and complete team-specific bonus quests. The catch: SideQuest has no backend — it's a single-browser, localStorage-only prototype. Real multiplayer (other people actually joining, real-time chat) would require standing up a server, database, and auth — a different project entirely.

**Scope for this project: simulate the social layer entirely client-side.** "Friends" are fake teammates you add yourself (name + emoji); their point contributions and chat activity grow deterministically over time via a seeded-random formula, computed live from timestamps — no background jobs, no unbounded storage growth. This keeps the app's core architecture (code-defined constants + localStorage-layered user data, seeded randomness for reproducible variety) intact and extends it rather than replacing it.

Explicitly out of scope: real accounts, real invites, a real backend, and any change to the app's locked two-accent (cyan/magenta) color system — team identity comes from name + emoji only.

## Data model

`lib/types.ts` changes:

```ts
export type QuestTier = "regular" | "daily" | "weekly" | "team";

export interface TeamMember {
  id: string;
  name: string;
  emoji: string;
  initialPoints: number;   // seeded-random at creation, gives an immediate non-zero total
  pointsPerHour: number;   // seeded-random at creation, small ongoing growth rate
  joinedAt: string;        // ISO timestamp
}

export interface Team {
  id: string;
  name: string;
  emoji: string;
  basePoints: number;      // presets keep their existing flavor value; custom teams start at 0
  isCustom: boolean;
  members: TeamMember[];
}

export interface ChatMessage {
  id: string;
  teamId: string;
  text: string;
  sentAt: string;          // ISO timestamp
}
```

Only real user-typed messages become `ChatMessage` records. Fake-teammate activity lines are generated on render (see Chat section) — never persisted, so storage can't grow unbounded.

## Team creation & storage

- `lib/teams.ts` keeps `TEAMS` (the 4 presets) as a code constant, each with `isCustom: false` and `members: []`.
- New `lib/storage.ts` additions: `loadCustomTeams()` / `saveCustomTeams()` (localStorage array of `Team`, `isCustom: true`), following the existing `load*`/`save*` + change-event pattern (`sidequest_custom_teams`, `sidequest:custom-teams-changed`).
- New `getAllTeams(): Team[]` in `lib/teams.ts` merges presets + loaded custom teams — the single read path every component uses instead of touching `TEAMS` directly.
- Teams page adds a "+ Create team" action (name + emoji input) that appends a new custom team (`basePoints: 0`, `members: []`) to storage and auto-selects it via the existing `useTeam` hook.
- Custom teams are deletable (small action on their card); presets are not. Deletion uses a native `window.confirm` since it destroys real local data (roster + chat) with no undo — the one place in the app that warrants a confirmation, since everything else here is either non-destructive or trivially reversible.

## Roster & contribution

- Whichever team is currently selected (`useTeam`'s `teamId`) shows a roster panel on the Teams page: list of `TeamMember`s with their live contribution, plus an "add teammate" form (name + emoji). Adding a member seeds `initialPoints` (random, ~15–60) and `pointsPerHour` (random, ~0.5–4) via the existing `pickN`/`mulberry32` seeded-random infra in `lib/seededRandom.ts` (extended with a general `seededFloat(seed, min, max)` helper), keyed by the member's `id`, so values are stable across reloads.
- Member contribution, computed live (no stored running total):
  ```ts
  function memberContribution(member: TeamMember, now: Date): number {
    const hoursElapsed = (now.getTime() - new Date(member.joinedAt).getTime()) / 3_600_000;
    return Math.round(member.initialPoints + member.pointsPerHour * Math.max(0, hoursElapsed));
  }
  ```
- `lib/teamLeaderboard.ts`'s `getTeamLeaderboard` total becomes:
  `basePoints + Σ memberContribution(member) + (yourPoints if team.id === currentTeamId else 0)`.
- This is a pure function of existing data plus `Date.now()` — reused by both the Teams page roster and the cross-team `TeamLeaderboardList`.

## Team quests

- New tier `"team"` in `lib/quests.ts`, resets daily like the existing daily-exclusive mechanism, but seeded per **team + date** (`` `team:${teamId}:${dateKey}` ``) so different teams see a different quest — reuses the existing `pickN` pattern from `getDailyExclusiveQuests`.
- New `getTeamExclusiveQuest(teamId, date)` picks 1 quest from the pool excluding that day's personal daily/weekly exclusives.
- `awardedPointsFor` gains a `"team"` branch: `Math.round(quest.points * TEAM_BONUS_MULTIPLIER)` with `TEAM_BONUS_MULTIPLIER = 2` (between daily's 1.5x and weekly's 3x).
- Completing it goes through the existing `addCompletion`/`usePoints` flow exactly like daily/weekly — it awards to your personal total the normal way. No separate "team points" ledger is needed: the leaderboard formula above already folds your personal points into your current team's total, so a team-quest completion shows up in the team total automatically.
- **Placement:** rendered as a `QuestCard` directly on the Teams page (below the roster/chat), scoped to the currently selected team — not in Browse's grid or Home's single-quest rotation. `isCompletedInPeriod` (existing helper) gates completion/locked state using `periodKey = dateKey` same as daily exclusives.

## Chat

- Per-team chat panel on the Teams page (visible for whichever team is currently selected).
- Text input appends a real `ChatMessage` (author = you) to a new `loadChatMessages(teamId)`/`saveChatMessages(teamId, messages)` pair in `lib/storage.ts`, backed by a single `sidequest_chat` localStorage key holding a `Record<teamId, ChatMessage[]>` — one storage entry total, not one per team.
- Interleaved with your real messages: deterministically-generated activity lines per fake teammate (e.g. "Jamie completed a quest (+18 pts)"), derived the same seeded way as their contribution growth — a capped number (e.g. up to 5) of synthetic events per member, spaced pseudo-randomly between `joinedAt` and now, regenerated on every render rather than stored. Combined with real messages and sorted by timestamp for display.

## Visual

- No new colors. Everything uses the existing cyan/magenta accent system and the retro-arcade chrome (thick borders, pixel-font labels for headings/badges/scores, hard-shadow buttons). Team identity is conveyed through name + emoji only, matching the earlier decision to keep the palette locked.
- New UI pieces (create-team form, roster list, add-teammate form, chat panel) follow the same component conventions already established: `border-4 border-border`, `font-pixel` for labels/headings, `font-mono tabular-nums` for point figures, hard-shadow buttons for primary actions.

## Files touched

- `lib/types.ts` — `TeamMember`, `ChatMessage`, `Team.isCustom`/`members`, `QuestTier` gains `"team"`.
- `lib/teams.ts` — presets gain `isCustom`/`members`; new `getAllTeams()`.
- `lib/teamLeaderboard.ts` — total formula includes member contributions.
- `lib/quests.ts` — `getTeamExclusiveQuest`, `TEAM_BONUS_MULTIPLIER`, `awardedPointsFor` team branch.
- `lib/seededRandom.ts` — add `seededFloat(seed, min, max)`.
- `lib/storage.ts` — custom teams load/save, chat messages load/save.
- `hooks/useTeam.ts` — no structural change; still just tracks selected id, now resolved against `getAllTeams()`.
- New `hooks/useCustomTeams.ts` and `hooks/useChat.ts` (or folded into the Teams page directly if thin enough — decide during planning) following the existing hook pattern.
- `app/teams/page.tsx` — create-team form, roster panel, team-quest card, chat panel.
- `components/TeamLeaderboardList.tsx` — no visual change, consumes the updated total.
- New components: a roster list item, add-teammate form, chat panel (exact component boundaries decided during planning).

## Verification

1. `npx tsc --noEmit` and `npm run lint` clean.
2. Create a custom team, confirm it appears in the picker and leaderboard, auto-selects.
3. Add a fake teammate, confirm a non-zero contribution shows immediately and the team leaderboard total reflects it.
4. Complete the team quest, confirm it's gated to the Teams page, awards to personal points, locks for the rest of the day, and the team leaderboard total updates accordingly.
5. Send a chat message, reload the page, confirm it persists; confirm fake-teammate activity lines still appear (regenerated, not stored) and don't duplicate or grow unbounded across reloads.
6. Delete a custom team, confirm the confirm-dialog gate, and that selection falls back to the default preset team if the deleted team was selected.
7. Visual: confirm no new colors were introduced; new panels match existing retro-arcade chrome in both light and dark mode.
