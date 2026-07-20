# SideQuest — Retro-Arcade Visual Redesign (Design)

## Context

SideQuest's first visual redesign (see `2026-07-20-quest-tiers-teams-browse-design.md`'s companion redesign, tokens in `app/globals.css`) fixed real problems — an unbranded default palette, a rendering bug, zero motion — but the result reads as competent and inoffensive rather than distinctive. The direction ("gamified but not childish, one restrained accent") was itself too generic to force a memorable outcome; the toolchain (`impeccable` for the token methodology, `design-taste-frontend` for the anti-slop process, Anthropic's `frontend-design` as a light calibration check) is being kept as-is. What changes is the brief: a specific, opinionated **8-bit/Game Boy × neon arcade cabinet** direction, chosen because it gives SideQuest an identity no generic "quest app" brief would produce.

This is a full visual rebuild — every UI surface gets restyled — but the boundary from the first redesign holds: `lib/` and `hooks/` (quest pools, points math, completions, teams) are untouched. Routes and information architecture are untouched. Only tokens, typography, component chrome, and motion change.

## Visual direction

**Color.** Dark becomes the primary look regardless of OS preference (a light mode still exists as a secondary/optional toggle, restyled to match but flat — no glow). Background is a near-black with a cool blue-violet tint rather than a true neutral black, keeping it from feeling like a plain dark-mode toggle:

- `--surface`: `oklch(0.13 0.015 265)` (page background)
- `--surface-raised`: `oklch(0.19 0.02 265)` (cards/panels)
- Borders: near-black, high-contrast, thick (chunky "cabinet" framing, not the current hairline)

Two neon accents, each with a functional job rather than being purely decorative:

- **Neon cyan** `oklch(0.85 0.18 195)` — primary accent: points figures, primary CTAs, active nav indicator, standard-tier completions. Replaces the current trail-orange accent everywhere it's used today.
- **Neon magenta** `oklch(0.75 0.25 350)` — reserved for exclusive tiers: daily/weekly badges, locked-state glow, bonus banners. Gives the two-tone neon-signage look a real reason to exist by doubling as the existing tier-distinction need (regular vs. daily vs. weekly).

The six category hues (travel/social/creative/adventure/wellness/learning) keep their current hue spacing (210°/350°/300°/130°/175°/255°) but move to higher lightness/chroma so they read as neon signage rather than pastel chips — magenta's hue (350°) already coincides with the social category's current hue, so social's category color and the exclusive-tier magenta will be visually related; treated as acceptable since they're used in different contexts (a category chip vs. a tier badge) and won't appear ambiguous side-by-side.

Light mode keeps the identical chunky-border/pixel-accent chrome and layout, but goes flat/matte: solid ink-toned colors substitute for the neons, no glow box-shadows. It should read as "the same cabinet in daylight," not a washed-out neon.

**Typography.** Geist Sans stays for body copy and descriptions (legibility-critical text is explicitly out of scope for the pixel treatment). Geist Mono keeps its existing role for dense tabular alignment where that's still the better fit (e.g. leaderboard rank/points columns' visual density). New: **Press Start 2P** (Google Fonts, OFL-licensed, loaded via `next/font/google` following the exact pattern already used for Geist Sans/Mono in `app/layout.tsx`) is added for headings, tier badges, nav labels, and point scores/badges.

Press Start 2P is wide and single-weight — it gets unwieldy fast at higher character counts. Point figures rendered in it (Nav pill, QuestCard badge) use a constrained type scale with tightened tracking rather than scaling up with digit count, so a 4-digit total doesn't overflow its container. If a specific total ever proves visually broken during implementation, fall back to Geist Mono + `tabular-nums` for that one instance rather than fighting the pixel font — legibility wins over dogmatic consistency.

**Chrome.** Cards and buttons move from the current soft `rounded-card`/`rounded-control` tokens to zero/near-zero border-radius with thick (3-4px) high-contrast borders — a blocky "cartridge" edge. Buttons get an offset hard-shadow (`box-shadow: 3px 3px 0 <ink>`) that collapses to flush (shadow removed, element shifted) on `:active` — a literal pixel-button-press effect that also serves as tactile "impact" feedback without needing a separate mechanism.

**Motion.** The current scale-based `pulse-once` keyframe (Nav points pill) becomes a **glow-pulse**: box-shadow bloom/fade in the relevant neon (cyan for standard, magenta for exclusive-tier events) instead of a size change. A new **screen-shake** keyframe (short translate wiggle, ~250ms, 2-3 oscillations) fires on quest completion — sized larger for exclusive-tier bonus completions than for regular ones, giving completions a felt hierarchy that matches the points hierarchy. The existing `crossfade-in`/`row-in` entrance keyframes are kept as-is (still fit the direction). `prefers-reduced-motion: reduce` continues to collapse all animation/transition durations to ~0, including the new glow-pulse and screen-shake.

**Explicitly out of scope:** sound effects, CRT/scanline overlays, and pixel-snap (discrete-step, non-eased) transitions were all considered and declined for this pass — visual-only, smooth-eased motion, no cabinet-texture overlay.

## Files touched

Presentation-only, same boundary as the previous redesign — no changes to `lib/` or `hooks/`:

- `app/globals.css` — full token replacement: dark-primary palette, neon cyan/magenta accents, pixel-font CSS variable, chunky-border/zero-radius tokens, glow-pulse + screen-shake keyframes, light-mode flat-variant overrides
- `app/layout.tsx` — add `Press_Start_2P` via `next/font/google`, same pattern as the existing Geist loading; update `viewport.themeColor` for the new dark-primary background
- `components/Nav.tsx` — points pill onto neon-cyan glow-pulse + pixel font; active link indicator restyled onto the new chrome
- `components/QuestCard.tsx` — card/button chrome to blocky borders + hard-shadow buttons; tier badges onto neon-magenta; completion banner triggers screen-shake (larger for daily/weekly)
- `components/LeaderboardList.tsx`, `components/TeamLeaderboardList.tsx` — row chrome restyled, rank/points columns retoned, existing stagger entrance kept
- `app/page.tsx`, `app/browse/page.tsx`, `app/teams/page.tsx`, `app/leaderboard/page.tsx` — heading/skeleton/filter-chip retoning onto new tokens; no structural/layout change

## Verification

1. `npx tsc --noEmit` and `npm run lint` clean.
2. In-browser: dark is the default regardless of OS scheme; toggling to light mode holds up as a flat/matte variant of the same chrome (no glow); all six category neons stay legible and distinguishable from each other and from the two accent neons on the dark background.
3. Press Start 2P doesn't overflow or wrap awkwardly at the largest realistic point totals (Nav pill, QuestCard badge, leaderboard columns).
4. Exercise the full flow: complete a regular quest → glow-pulse + standard screen-shake; complete a daily/weekly exclusive → magenta glow + larger screen-shake + locked state afterward.
5. Toggle `prefers-reduced-motion` (Chrome DevTools rendering emulation) and confirm glow-pulse and screen-shake both collapse to instant/none, matching existing entrance-animation behavior.
6. Spot-check contrast: neon-on-dark text/badge pairs and light-mode flat pairs, both against WCAG AA where text is involved.
