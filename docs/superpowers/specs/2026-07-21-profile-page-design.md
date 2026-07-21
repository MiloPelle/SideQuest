# Profile Page — Design

## Context

SideQuest has no dedicated place to see "you" — no editable identity, no history beyond the live points total, and no payoff for playing beyond the number going up. `completions` already records every quest with its category, tier, and timestamp, and `lib/leaderboard.ts` already computes a rank against `MOCK_PLAYERS` using a hardcoded `"You"` / `⭐` identity. This project adds a `/profile` page that turns that existing data into identity, stats, achievements, and a lightweight gamification loop — a customizable pixel-art human character (the avatar itself, not an emoji) with a free base look plus unlockable outfits — entirely client-side, no backend, no new dependencies. UI chrome stays within the app's locked cyan/magenta accent system, with one narrow exception: the character's own skin tone and hair color, which need a small dedicated illustration palette (see "Identity & Character").

## Identity & Character

The avatar is not an emoji — it's a small customizable human character. Identity and character customization are one system, not two.

- New `Profile` type: `{ name: string }`. Stored at `sidequest_profile`, following the existing `load*`/`save*` + change-event pattern (`PROFILE_KEY`, `PROFILE_CHANGED_EVENT`) in `lib/storage.ts`. Defaults to `{ name: "You" }` when unset — matching current behavior exactly until edited. No avatar field lives here; appearance is a separate concern (below).
- New `CharacterAppearance` type: `{ skinTone: string; hairColor: string }` — the character's base look, freely selectable from a small fixed swatch set (~4–5 skin tones, ~4–5 hair colors) from the very start. Not gated by achievements or the shop — this is the character's fundamental look, not a reward. New `lib/characterAppearance.ts` exports `SKIN_TONES` and `HAIR_COLORS` as code constants. Stored at `sidequest_character_appearance`, same load/save/event pattern.
  - **Explicit exception to "no new colors":** the app's existing rule (reuse only `accent`/`exclusive`/`cat-*` tokens) governs *semantic UI color* — badges, borders, chrome. Skin tone and hair color are illustration colors for a human figure, a different category entirely (cyan or magenta skin would look wrong). This is the one place the project introduces a small dedicated palette outside the token system. Hat/outfit/accessory items are unaffected and keep using existing tokens exactly as speced below.
- New `hooks/useProfile.ts` (same shape as `useTheme`/`useTeam`): `{ profile, updateProfile, loaded }` — name only. Base appearance + owned/equipped items are managed together by `hooks/useCharacter.ts` (see Character customization).
- Two rendering components, split by context:
  - `components/CharacterPreview.tsx` — full blocky body (head/torso/legs) using `skinTone`/`hairColor` plus equipped hat/outfit/accessory. **Profile page only.**
  - `components/CharacterFaceIcon.tsx` (new) — compact head-only render: skin tone + hair + equipped hat if any (outfit/accessory don't apply to a head-only icon). Used everywhere the old emoji avatar appeared (leaderboard row, etc.) — small contexts get the simplified icon, not a shrunk full body.
- `lib/leaderboard.ts`'s `getLeaderboard` takes `(yourPoints, yourName)` instead of hardcoding `name: "You", avatar: "⭐"` — no avatar data passed in at all. Mock/NPC players (`lib/players.ts`) keep their existing plain emoji `avatar` field unchanged; they're not customizable characters, only the real player is. `components/LeaderboardList.tsx` (currently renders `player.avatar` as raw text at line 25) swaps to conditionally render `<CharacterFaceIcon />` when `player.isCurrentUser`, plain emoji text otherwise. `lib/types.ts`'s `Player.avatar` becomes NPC-only. `app/leaderboard/page.tsx` passes `useProfile()`'s name through.
- **Teams unaffected**: fake teammates (`TeamMember`) keep their existing plain-emoji field — only the real player's identity becomes the character system, not NPCs.
- **Second hardcoded-identity spot to fix**: `lib/chat.ts`'s `getChatFeed` hardcodes `author: "You"` for real messages — once `Profile.name` is editable, this should read the real name too (small addition, easy to miss since it wasn't part of the original leaderboard-only identity fix).
- New `/profile` route, 5th link in `Nav.tsx`'s `LINKS` array.
- Profile page top section ("Identity & Character"): name input, skin-tone swatch picker, hair-color swatch picker, live full `CharacterPreview`, Save button in the existing pixel-button chrome.

## Stats block

- **Rank**: reuse `getLeaderboard(totalPoints, profile)`, find your index. Show rank (`#N of M`) and a **distance-to-next-rank** line: points gap to whoever's directly above you (`players[yourIndex - 1].points - yourPoints`); if rank 1, show a "you're #1" state instead.
- **Team**: current team's name/emoji via `useTeam` + `getAllTeams()` (from the Teams project), linking to `/teams`. If the Teams project hasn't shipped yet when this is implemented, this becomes a simple `useTeam` + `TEAMS` lookup instead — noted as a soft dependency, not a hard blocker.
- **Level**: `level = Math.floor(totalPoints / 100) + 1`. Title ladder by level bracket:
  | Levels | Title |
  |---|---|
  | 1–4 | Novice Wanderer |
  | 5–9 | Restless Explorer |
  | 10–14 | Seasoned Adventurer |
  | 15–19 | Quest Veteran |
  | 20–24 | Legendary Wanderer |
  | 25+ | Quest Master |

  Progress bar shows `totalPoints % 100` toward the next level. New `lib/leveling.ts`: `getLevel(totalPoints)`, `LEVEL_TITLES`.

## Radar chart

- Custom SVG, no charting library. 6 axes, one per `QuestCategory`. Axis value = sum of `pointsAwarded` for completions in that category (`completions.filter(c => quest-for(c).category === cat).reduce(sum, pointsAwarded)` — needs a `questId → category` lookup, built once from `QUESTS`).
- Scale: `max(highestAxisValue, 50)` as the outer ring, so a fresh profile with near-zero values doesn't render as a degenerate point.
- New `lib/categoryStats.ts`: `getCategoryPoints(completions): Record<QuestCategory, number>`. New `components/RadarChart.tsx` (pure SVG, takes the record + scale).

## Achievement catalog

All pure functions over `completions` — no new gameplay state except the "seen" set below. New `lib/achievements.ts`:

```ts
export type AchievementTier = 1 | 2 | 3; // weight tiers, not colors

export interface Achievement {
  id: string;
  track: "points" | "completions" | "category" | "streak" | "first";
  tier?: AchievementTier;     // absent for "first" achievements, which render in magenta instead of a weight tier
  label: string;
  description: string;
  grantsItemId?: string;      // top-tier / firsts link to lib/characterItems.ts
}
```

- **Point milestones**: totalPoints ≥ 100 / 500 / 1500 → tiers 1/2/3.
- **Completion-count milestones**: completions.length ≥ 10 / 50 / 150 → tiers 1/2/3.
- **Category mastery**: per category, completions in that category ≥ 3 / 8 / 15 → tiers 1/2/3 (6 categories × 3 tiers).
- **Streaks**: longest consecutive-day streak (computed from `completedAt` dates, deduped by day) ≥ 3 / 7 / 30 → tiers 1/2/3.
- **Firsts**: first completion with `tier === "daily"`, first with `tier === "weekly"`, first with `tier === "team"` (once the Teams project's quest tier exists — until then this achievement just can't be earned yet, no special-casing needed since it's a pure check against completion data that doesn't exist yet).

`computeEarnedAchievements(completions): Achievement[]` returns every achievement whose condition currently holds.

**Rendering (no new colors):** tier 1/2/3 badges render in the existing cyan accent with increasing visual weight — tier 1: plain border; tier 2: border + `accent-wash` fill; tier 3: border + fill + `glow-pulse-accent`. Firsts render in magenta (`exclusive` tokens), consistent with magenta already meaning "exclusive" elsewhere in the app.

**Unlock animation:** new `sidequest_seen_achievements` storage key (`string[]` of achievement ids). On profile load, diff `computeEarnedAchievements` against the seen set — newly-earned ones play `glow-pulse` + `screen-shake` once, then get added to the seen set. This same diff is also what triggers auto-granting character items (see below), so it's computed once and used for both.

**Heatmap:** 12-week GitHub-style grid (7 rows × 12 cols) of completion activity by day, built from `completedAt` dates. New `lib/heatmap.ts`: `getHeatmapWeeks(completions): { date: string; count: number }[][]`. Sits alongside the streak badges.

## Character customization

Unlockable layer on top of the always-available base appearance from "Identity & Character" above: hat, outfit, and accessory slots, earned via achievements or bought in the shop.

- New `lib/types.ts` additions:
  ```ts
  export type CharacterSlot = "hat" | "outfit" | "accessory";

  export interface CharacterItem {
    id: string;
    slot: CharacterSlot;
    label: string;
    cost: number;                        // shop price; irrelevant for achievement-granted items
    unlockSource: "achievement" | "shop";
    // visual def: shape + token-based color, no new hex values
    color: "accent" | "exclusive" | `cat-${QuestCategory}`;
  }

  export interface OwnedItem {
    itemId: string;
    source: "achievement" | "shop";
    unlockedAt: string;
  }

  export type EquippedItems = Record<CharacterSlot, string | null>;
  ```
- New `lib/characterItems.ts`: `CHARACTER_ITEMS` catalog (code constant, same pattern as `QUESTS`/`TEAMS`). Outfit-slot items use the 6 `cat-*` tokens as their color (already contrast-checked, no new palette). Hat/accessory items are simple code-drawn shapes rendered in `accent` or `exclusive`. Exact shape geometry (SVG paths/rects) decided during planning — mechanism, not values, is the spec-level concern.
- The top tier (tier 3) of each achievement track, plus all 3 "firsts," each set `grantsItemId` pointing at one `CHARACTER_ITEMS` entry (`unlockSource: "achievement"`, `cost` unused). Remaining catalog items are `unlockSource: "shop"` with a cost.
- New storage: `sidequest_owned_items` (`OwnedItem[]`), `sidequest_equipped_items` (`EquippedItems`, defaults to all-`null`).
- **Auto-grant:** part of the same achievement-diff pass — for each newly-earned achievement with `grantsItemId`, add an `OwnedItem` (`source: "achievement"`) if not already owned.
- **Currency:** `totalPoints` is never decremented — it stays a pure sum of `completions`, so rank/team totals are unaffected by spending. **Spendable balance** = `totalPoints - Σ cost of owned items where source === "shop"`. New `lib/wallet.ts`: `getSpendableBalance(totalPoints, ownedItems)`.
- **Character rendering:** layered on top of `CharacterPreview.tsx`'s base body (see "Identity & Character") — equipped hat/outfit/accessory render based on `EquippedItems` + `CHARACTER_ITEMS` lookup. No separate rendering component; this is the same `CharacterPreview` with more layers.
- **Customize panel:** for each slot, show owned items (from `sidequest_owned_items`) as selectable swatches; selecting one updates `sidequest_equipped_items`.
- **Shop panel:** show not-yet-owned `unlockSource: "shop"` items with their cost, disabled if spendable balance is insufficient; purchasing adds an `OwnedItem` (`source: "shop"`).
- New `hooks/useCharacter.ts`: wraps base appearance (`CharacterAppearance`) + owned/equipped items + purchase/equip/appearance-update actions, following the existing hook conventions. One hook for the whole "how the character looks" concern.

## Placement

Single scrolling `/profile` page (no tabs, matching Browse/Teams' existing page style), top to bottom: identity & character (name, base appearance, live preview) → stats block (rank/team/level) → radar chart → achievements + heatmap → customize panel → shop panel.

## Files touched

- `lib/types.ts` — `Profile` (`{ name }` only), `CharacterAppearance`, `Achievement`, `AchievementTier`, `CharacterItem`, `OwnedItem`, `EquippedItems`; `Player.avatar` becomes NPC-only.
- `lib/storage.ts` — profile, character-appearance, seen-achievements, owned-items, equipped-items load/save + events.
- `lib/leaderboard.ts` — `getLeaderboard(yourPoints, yourName)`, no avatar param.
- `lib/chat.ts` — `getChatFeed`'s hardcoded `author: "You"` reads the real profile name instead.
- `components/LeaderboardList.tsx:25` — swap raw `player.avatar` text for `<CharacterFaceIcon />` when `player.isCurrentUser`.
- New `lib/leveling.ts`, `lib/categoryStats.ts`, `lib/achievements.ts`, `lib/heatmap.ts`, `lib/characterItems.ts`, `lib/characterAppearance.ts` (`SKIN_TONES`, `HAIR_COLORS`), `lib/wallet.ts`.
- New `hooks/useProfile.ts` (name only), `hooks/useCharacter.ts` (appearance + owned/equipped items).
- New `app/profile/page.tsx`.
- `components/Nav.tsx` — add Profile link; swap any avatar display for `CharacterFaceIcon`.
- New components: identity & character editor (name + swatch pickers), stats panel, `RadarChart.tsx`, achievement badge/list, heatmap grid, `CharacterPreview.tsx` (full, profile-only), `CharacterFaceIcon.tsx` (compact, everywhere else), customize panel, shop panel. Exact boundaries decided during planning.

## Verification

1. `npx tsc --noEmit` and `npm run lint` clean.
2. Edit name, confirm it updates the leaderboard's "You" row and team chat's message author after reload.
3. Change skin tone/hair color, confirm `CharacterPreview` updates immediately and `CharacterFaceIcon` reflects the same base look wherever it appears (leaderboard row) after reload.
4. Confirm rank, distance-to-next-rank, level/progress bar, and radar chart all reflect real completion data (spot-check against manually computed values).
5. Complete quests until at least one tier-3 achievement and one "first" are earned; confirm the unlock animation plays once, the achievement stays marked earned after reload, and the linked character item appears owned and equippable.
6. Purchase a shop item, confirm spendable balance decreases but total points / leaderboard rank / team total are unaffected.
7. Equip items across all 3 slots, confirm `CharacterPreview` reflects the equipped state and persists after reload.
8. Visual: confirm no colors outside the existing token set were introduced anywhere except the skin-tone/hair-color swatches; tier weight is visually legible (1 vs 2 vs 3) without new colors; firsts are visually distinct via magenta.
