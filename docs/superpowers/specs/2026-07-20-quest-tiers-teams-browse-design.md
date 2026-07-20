# SideQuest — Quest Tiers, Teams & Browse (Design)

## Context

SideQuest's phase-1 prototype (quest → points → leaderboard, local-only via `localStorage`, no accounts/backend) works end-to-end and has a finished visual redesign on top of it. This spec covers the next content/feature pass, requested directly (not a visual change): richer quest mechanics and a social layer, still without introducing a backend — accounts remain deferred to a later phase.

Three additions, all local-only:

1. **Time-limited exclusive quests** — a small daily pool and one weekly quest, shared identically across devices via date-seeded deterministic selection (no server needed), worth bonus points, completable once per period.
2. **Teams** — the player joins one of a handful of fake pre-seeded teams (same prototype pattern as the existing fake leaderboard players); their points roll into that team's total on a new team leaderboard. Switchable anytime.
3. **Browse page** — a filterable, sortable view of every quest currently live (regular + today's exclusives), so players can pick deliberately instead of only rolling random.

The existing random-quest-per-visit flow on Home stays the default entry point; Browse is additive, not a replacement.

## Data model

### Quest pools (`lib/quests.ts`)

The curated quest list is unchanged in shape (`id`, `category`, `title`, `description`, `points`). Three derived pools are computed from it and the current date:

- **Daily exclusive pool** — 3 quests, chosen by a seeded PRNG keyed on the ISO calendar date string (e.g. `"2026-07-20"`). Same seed everywhere → same 3 quests on every device, no server round-trip. Rotates at local midnight.
- **Weekly exclusive quest** — 1 quest, chosen by a seeded PRNG keyed on an epoch-week bucket (`Math.floor(daysSinceEpoch / 7)` — a simple deterministic bucket, not calendar-aware ISO week math). The weekly pick is excluded from the daily pool's candidate set first, so the two never collide on the same day.
- **Regular pool** — the full curated list minus the 4 exclusive IDs for the current date. This is what Home's random roll and Browse's "regular" quests draw from, so a quest is never ambiguously both "today's random pick" and "today's exclusive" at once.

Seeded RNG is a small local implementation (e.g. mulberry32 keyed by a hash of the seed string) — no new dependency.

### Points

- Regular: `quest.points`, unchanged, repeatable indefinitely (matches current behavior).
- Daily exclusive: `round(quest.points * 1.5)`.
- Weekly exclusive: `round(quest.points * 3)`.

### Completions (`lib/types.ts`, `hooks/usePoints.ts`)

`Completion` gains two fields:
- `tier`: `"regular" | "daily" | "weekly"`
- `periodKey`: the date string (daily) or week-bucket string (weekly) the completion belongs to; omitted/unused for regular.

Before allowing completion of an exclusive quest, check existing completions for a matching `questId` + `tier` + `periodKey`. If one exists, the quest is locked (Complete button replaced with a disabled "Completed today" / "Completed this week" state) until the next period's seed rotates in. Regular quests keep no such check, matching current unlimited-repeat behavior.

### Teams (`lib/teams.ts`, new)

A static seeded array of 4 fake teams: `{ id, name, emoji, basePoints }`, `basePoints` pre-populated so each team looks active (same pattern as `lib/players.ts`'s fake leaderboard players). No real membership beyond the current user — this is a prototype of the mechanic, not real multiplayer.

Selected team persists in `localStorage` (new key, e.g. `sidequest_team`) via an extension of the existing `lib/storage.ts` pattern (load/save + a custom change event, mirroring `COMPLETIONS_CHANGED_EVENT`, so multiple hook instances — e.g. Nav and the Teams page — stay in sync same-tab, same fix as the points-pill bug from phase 1). Switchable anytime; switching immediately moves the user's point contribution from the old team's displayed total to the new one.

A team's displayed total = its seeded `basePoints` + the current user's `totalPoints`, but only if the user is currently on that team.

## Pages & navigation

Nav (`components/Nav.tsx`) grows from 2 links to 4: **Quest / Browse / Leaderboard / Teams**.

### `app/browse/page.tsx` (new)

Grid/list of every quest live today: the regular pool plus the 3 daily + 1 weekly exclusives. Controls:
- Category filter (the existing 6 categories).
- Sort by points (ascending/descending).
- Exclusive quests carry a visible badge ("Today" / "This Week") using the existing category/accent token system, not a new ad-hoc color.

Each card is self-contained with its own Complete action — a compact variant of the existing `QuestCard` — so completing a quest found while browsing doesn't require navigating back to Home. Locked (already-completed-this-period) exclusives render in their disabled state here too.

### `app/teams/page.tsx` (new)

Team picker: 4 selectable cards (current team visually marked), switch anytime. Below it, a team leaderboard reusing the existing `LeaderboardList` visual pattern (hairline-bordered rows, mono tabular-nums points column, stagger-in animation), keyed by team instead of player, with the user's current team highlighted the same way the current-user row is highlighted today.

## Home screen change

`app/page.tsx`'s random roll now draws from the regular pool (excluding today's 4 exclusive IDs) instead of the full curated list. No other change to the existing complete/skip/crossfade flow.

## Files touched

**New:** `lib/teams.ts`, `hooks/useTeam.ts`, `lib/teamLeaderboard.ts`, `app/browse/page.tsx`, `app/teams/page.tsx`

**Changed:** `lib/types.ts` (Completion fields, Team type), `lib/quests.ts` (pool derivation + seeded RNG), `lib/storage.ts` (team persistence + change event), `hooks/usePoints.ts` (period-aware completion check), `components/QuestCard.tsx` (tier badge + locked/disabled state, used both on Home and in Browse's compact variant), `components/Nav.tsx` (2 new links)

**Untouched:** `lib/players.ts`, `lib/leaderboard.ts`, `app/leaderboard/page.tsx` (individual leaderboard stays exactly as-is), all visual/token work from the prior redesign pass.

## Testing / verification

1. Deterministic seed check: reloading repeatedly on the same date always yields the same 3 daily + 1 weekly picks; the picks differ from a manually-forced different date/week bucket.
2. Once-per-period enforcement: complete a daily exclusive → it locks immediately (Home, and if also visible in Browse); total points reflect the bonus exactly once; regular quests remain unlimited.
3. Team switching: switch teams → old team's total drops by the user's contribution, new team's total gains it, both immediately reflected on the Teams page. Nav's points pill is unaffected — it continues to show only the user's individual points, not team totals.
4. Browse filtering/sorting: category filter narrows the grid correctly; point sort toggles correctly in both directions; exclusive badges render distinctly from regular quests.
5. Regression: existing Home random-roll/complete/skip flow, individual leaderboard, and all redesign-pass animations/tokens are unaffected.
6. `npx tsc --noEmit` and `npm run lint` clean.
7. In-browser verification of the full new flow (per the `run` skill's requirement to drive it live, not just typecheck): roll a regular quest, complete a daily exclusive and confirm it locks, switch teams and confirm totals update, browse/filter/sort, confirm nothing regressed on Home/Leaderboard.
