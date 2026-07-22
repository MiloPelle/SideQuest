# SideQuest — Feature Backlog

A brainstormed list of candidate features for a future work session (human or Claude) to pull from. Unlike `docs/superpowers/specs/`, nothing here is spec-ready — each item still needs its own trip through brainstorming → design spec → plan → implementation, the same pattern Teams and Profile went through. Pick one, run it through that pipeline, ship it, come back for the next.

Ideas are blue-sky: nothing here was filtered for "fits the current local-only architecture." Items that would need a real backend, accounts, or server are marked **[needs backend]**. Everything else can be built the same way Teams/Profile were — pure `lib/` logic against `localStorage`, seeded-random determinism (`lib/seededRandom.ts`) for anything that needs to look "live" without a server.

Sizing is rough: **S** = a component and a bit of logic, likely a few hours. **M** = a new hook + a few components, roughly Teams-sub-feature-sized. **L** = a new `/route` or a system on the scale of the whole Teams or Profile feature.

---

## Progression & Gamification

**Prestige / Rebirth (L).** `getLevelInfo` in `lib/leveling.ts` currently has no ceiling — points just keep incrementing level forever past the level-25 "Quest Master" title. Add a voluntary reset: once a player hits level 25, they can prestige, which resets displayed level to 1 but keeps `totalPoints` intact for the leaderboard, adds a `prestigeCount` to `Profile`, and unlocks a new title track (e.g. "Quest Master ★2") plus a small cosmetic flair (a badge next to the name, similar to how `CharacterFaceIcon` renders next to the leaderboard row). The interesting design question is what "level" even means for leaderboard/stats purposes once it's prestige-relative rather than points-relative.

**Daily streak tracking + bonus multiplier (M).** `AchievementTrack` already includes `"streak"` in `lib/types.ts` and `lib/achievements.ts` has streak-tier achievements, but there's no general-purpose streak *stat* surfaced anywhere (Stats panel, leaderboard, etc.) — it's derived ad hoc for achievement checks. Pull that into a real `getStreakInfo(completions)` in a shared spot, show current/best streak on the Profile stats block, and consider a small point multiplier (stacking with the existing daily/weekly/team multipliers in `lib/quests.ts`) for streaks past some threshold.

**Quest chains / storylines (L).** Linked sequences of 3-5 quests that unlock in order (finish one, the next reveals), ending in a narrative payoff and a bonus reward. Needs a new `QuestChain` concept referencing existing `Quest` ids by order, plus per-player chain progress in storage — a genuinely new data shape, not just a new `Quest` field.

**Seasonal quest rotation / events (M).** Time-boxed themed quest sets (e.g. a two-week "New Year" pool) that temporarily replace or supplement the regular pool, using the same deterministic date-keyed picking already in `getDailyExclusiveQuests`/`getWeeklyExclusiveQuest`. Mostly a content + scheduling-window problem, not a new mechanic.

**Secondary currency for cosmetics ("shards") (S).** A currency earned only from streaks/achievements (not regular quest points), spent only in the character shop — keeps the leaderboard-facing point total meaningful while giving achievement hunting its own payoff, similar in spirit to how `lib/wallet.ts` already separates "spendable balance" from `totalPoints`.

---

## Social & Multiplayer Illusion

**Team vs. team rivalry challenges (L).** A weekly matchup between two teams (yours + a synthetic rival) with a synthetic score that ticks via the same `memberContribution` growth-curve pattern `lib/teamMembers.ts` already uses, displayed as a head-to-head bar. Winner gets a cosmetic banner for the week. This is the most natural "next Teams feature" — same synthetic-multiplayer trick, new framing.

**Friends / rival roster outside your team (M).** Follow individual synthetic players (not whole teams) and see their deterministic progress relative to yours — basically a personal leaderboard slice. Reuses the seeded-random player-growth pattern from teams but at the `Player` level instead of `TeamMember`.

**"Someone passed you" nudges (S).** A toast or banner on the leaderboard/home screen when a synthetic player's derived points cross yours — cheap, uses data that already exists, adds urgency without new systems.

**Team chat reactions (S).** Let the player react to a `ChatMessage` with a small emoji set; reactions are local-only and don't need to persist synthetic-side reactions, just render the player's own.

---

## Character & Customization

**New avatar slots: background, companion/pet, title badge (M).** `CharacterSlot` in `lib/types.ts` is currently `"hat" | "outfit" | "accessory"` — extending it to include a couple more slots is mechanically identical to the existing pattern (`CharacterItem`, `EquippedItems`, shop entries), just more surface area on `CharacterPreview.tsx`.

**Seasonal / limited-time cosmetic drops (M).** Items in `lib/characterItems.ts` that are only purchasable or earnable during a themed window (pairs naturally with the seasonal quest rotation above) — mechanically an `availableFrom`/`availableUntil` pair on `CharacterItem` plus shop filtering.

**Alternate unlockable palette themes (L, flag).** A cosmetic reward that swaps the app's accent colors for an unlocked alt palette. Worth calling out explicitly: this cuts directly against the "two semantic accent colors only, cyan/magenta duality" rule in the visual-redesign spec (`docs/superpowers/specs/2026-07-20-retro-arcade-visual-redesign-design.md`). Don't build this without deciding, on purpose, whether it's a deliberate identity exception (like the character skin-tone palette already is) or a bad idea.

**Idle/ambient avatar animations (S).** Small looping animation on `CharacterPreview.tsx` (blink, sway) using the existing fixed keyframe set in `globals.css` rather than inventing new motion.

---

## Content & Quest Variety

**User-authored custom quests (L).** `Quest.source` is already typed as `"curated" | "user"` and `createdBy` already exists on the type — the data model has clearly been left open for this, but there's no UI to create one. Needs a form (title/description/category/difficulty), validation, and a decision on whether user quests can enter the daily/weekly/team exclusive rotation or stay in the regular pool only.

**Location/time-gated quests (M).** Quests that only appear during a certain time window (morning-only, weekend-only) — a filtering layer on top of `getRegularPool`, same deterministic-by-date approach already used for daily/weekly picks.

**Quest of the day "spotlight" (S).** A single deterministically-picked quest (distinct from the daily-exclusive tier) rendered with special styling on the home screen — cheap, no new data model, just a new seeded pick + a highlighted card variant.

**Per-category mastery tiers (M).** After enough completions in a category, unlock a harder variant pool for that category (ties into the achievements system's existing per-category track) — rewards specialization rather than breadth.

---

## Meta, UI & Quality-of-Life

**Settings page (M).** Data export/import (dump/restore the `localStorage` state as JSON), a full data reset, and a home for the theme toggle (currently presumably inline in the nav) — the one piece of "plumbing" every local-storage-only app eventually needs.

**Sound effects layer (S).** A small fixed set of sound effects (quest complete, achievement unlock, level up) gated by a mute toggle — same "small reusable set, not one-off per component" philosophy the motion system already follows.

**Onboarding / first-run tutorial (M).** A short guided intro for a brand-new player (empty state on `/`, first profile visit) — the app currently has no first-run experience distinct from just landing on an empty state.

**PWA / installable support (S-M).** Manifest + service worker so the app can be added to a home screen and opens full-screen — fits a genuinely local-only app well since there's no backend to complicate offline behavior.

**Stats history / trend charts (M).** A points-over-time or completions-over-time chart on the Profile page, alongside the existing radar chart and heatmap — needs completions to be aggregated by day/week rather than just counted, but no new data model.

---

## How to use this

Don't try to build all of this in one sweep — that's what made this a backlog and not a plan. Pick one item, treat its bolded name as the seed for `superpowers:brainstorming`, and let that skill ask the clarifying questions it needs (data model specifics, exact mechanics, whether it deserves its own route). Bias toward finishing one item — spec, plan, implementation, review — before starting the next, the way Teams and Profile were each done as a complete pass.
