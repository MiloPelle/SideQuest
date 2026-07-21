# Retro-Arcade Visual Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle every SideQuest UI surface into the approved 8-bit/Game Boy × neon-arcade direction (dark-primary, neon cyan/magenta accents, pixel-font accents, chunky blocky chrome, glow-pulse + screen-shake motion) without touching quest/points/team logic.

**Architecture:** Pure presentation pass. A full token rewrite in `app/globals.css` (now attribute-driven via `data-theme`, not OS `prefers-color-scheme`) plus a new `Press_Start_2P` font drive every downstream component; a small theme-storage/hook pair (mirroring the existing `useTeam`/`lib/storage.ts` pattern) adds a persisted light/dark toggle. `lib/` (quest pools, points, completions, teams, leaderboard math) and existing hooks other than the new one are untouched.

**Tech Stack:** Next.js 16 (App Router, TypeScript, Turbopack), React 19, Tailwind v4 (`@theme inline` token mapping), `next/font/google`.

## Global Constraints

- `lib/` is untouched except adding `loadTheme`/`saveTheme`/`Theme`/`THEME_KEY`/`THEME_CHANGED_EVENT` to `lib/storage.ts` — same shape as the existing `loadTeamId`/`saveTeamId` pair. No changes to quest pools, points math, completions, or teams logic.
- No new Vitest tests are needed for this pass. `loadTheme`/`saveTheme` are trivial storage getters/setters, matching the existing untested `loadTeamId`/`saveTeamId` precedent — pure-logic modules (`lib/quests.ts`, `lib/completions.ts`, `lib/teamLeaderboard.ts`) aren't touched. All UI/hook/page changes are verified manually in-browser, matching this project's established pattern.
- Dark is the default look regardless of OS `prefers-color-scheme` — theming is driven entirely by a `data-theme` attribute on `<html>`, not a media query. Remove the old `@media (prefers-color-scheme: dark)` block from `globals.css` entirely.
- Radius tokens (`--radius-card`, `--radius-control`) go to `0px` globally — do not add `rounded-*` classes anywhere in touched files; remove `rounded-full` where present (badges/chips/pills become blocky rectangles, consistent with the 8-bit direction).
- Two accent tokens, each with one job: `accent` (neon cyan) for standard/primary UI, `exclusive` (neon magenta) for daily/weekly exclusive-tier elements. Never use `exclusive` for anything else.
- Pixel font (`font-pixel`, mapped to `Press Start 2P`) is accents-only: page `h1` short titles, `Nav`'s wordmark/links, tier badges, and point-value badges (`Nav` pill, `QuestCard` points badge). Body copy, descriptions, and any full-sentence heading (Home's `"Bored? Here's your quest."` specifically) stay in Geist Sans — that heading reads as prose, not a label, so it's exempt from the pixel treatment. Leaderboard/team row names and point columns stay on Geist Mono (`tabular-nums`) — pixel font is not used for dense list rows.
- Windows shell note: every `Bash` invocation in this plan needs `export PATH="/c/Program Files/nodejs:$PATH"` prefixed, since PATH changes don't persist across tool calls.
- Verify every task with `npx tsc --noEmit` and `npm run lint` (both must be clean) before committing.
- Commit after every task individually (matches this project's established per-task commit pattern) — do not batch multiple tasks into one commit.

---

### Task 1: Rewrite `app/globals.css` — retro-arcade token system

**Files:**
- Modify: `app/globals.css` (full rewrite)

**Interfaces:**
- Produces (consumed by every later task): CSS custom properties `--surface`, `--surface-raised`, `--ink-950/700/500`, `--border`, `--accent-500/600/content/wash/glow`, `--exclusive-500/600/content/wash/glow`, `--success/wash`, `--cat-{travel,social,creative,adventure,wellness,learning}` + `-wash` variants; Tailwind utilities generated via `@theme inline`: `bg-surface`, `bg-surface-raised`, `text-ink`, `text-ink-soft`, `text-ink-muted`, `border-border`, `bg-accent`/`border-accent`/`text-accent`, `text-accent-content`, `bg-accent-wash`, `bg-exclusive`/`border-exclusive`/`text-exclusive`, `text-exclusive-content`, `bg-exclusive-wash`, `border-success`/`text-success`, `bg-success-wash`, `border-cat-*`/`bg-cat-*-wash`/`text-cat-*` (six categories), `font-pixel` (bound to `--font-press-start-2p`, defined by Task 2), `rounded-card`/`rounded-control` (both `0px`). Keyframe names: `glow-pulse-accent`, `glow-pulse-exclusive`, `screen-shake`, `screen-shake-big`, plus unchanged `fade-in-scale`, `crossfade-in`, `row-in`.
- Consumes: nothing (first task).

- [ ] **Step 1: Replace the full contents of `app/globals.css`**

```css
@import "tailwindcss";

:root {
  /* Retro-arcade: dark is the primary/default look, driven by [data-theme],
     not prefers-color-scheme. See docs/superpowers/specs/2026-07-20-retro-arcade-visual-redesign-design.md */
  --surface: oklch(0.13 0.015 265);
  --surface-raised: oklch(0.19 0.02 265);

  --ink-950: oklch(0.97 0.008 265);
  --ink-700: oklch(0.84 0.01 265);
  --ink-500: oklch(0.64 0.012 265);

  --border: var(--ink-950);

  --accent-500: oklch(0.85 0.18 195);
  --accent-600: oklch(0.78 0.19 195);
  --accent-content: oklch(0.13 0.02 195);
  --accent-wash: oklch(0.85 0.18 195 / 0.14);
  --accent-glow: oklch(0.85 0.18 195 / 0.55);

  --exclusive-500: oklch(0.75 0.25 350);
  --exclusive-600: oklch(0.68 0.24 350);
  --exclusive-content: oklch(0.98 0.02 350);
  --exclusive-wash: oklch(0.75 0.25 350 / 0.16);
  --exclusive-glow: oklch(0.75 0.25 350 / 0.55);

  --success: oklch(0.8 0.19 145);
  --success-wash: oklch(0.8 0.19 145 / 0.14);

  --cat-travel: oklch(0.78 0.16 210);
  --cat-travel-wash: oklch(0.78 0.16 210 / 0.16);
  --cat-social: oklch(0.78 0.2 340);
  --cat-social-wash: oklch(0.78 0.2 340 / 0.16);
  --cat-creative: oklch(0.78 0.18 300);
  --cat-creative-wash: oklch(0.78 0.18 300 / 0.16);
  --cat-adventure: oklch(0.8 0.15 130);
  --cat-adventure-wash: oklch(0.8 0.15 130 / 0.18);
  --cat-wellness: oklch(0.8 0.12 175);
  --cat-wellness-wash: oklch(0.8 0.12 175 / 0.17);
  --cat-learning: oklch(0.8 0.16 255);
  --cat-learning-wash: oklch(0.8 0.16 255 / 0.16);
}

:root[data-theme="light"] {
  --surface: oklch(0.98 0.006 265);
  --surface-raised: oklch(1 0 0);

  --ink-950: oklch(0.16 0.012 265);
  --ink-700: oklch(0.32 0.01 265);
  --ink-500: oklch(0.48 0.01 265);

  --accent-500: oklch(0.5 0.13 195);
  --accent-600: oklch(0.44 0.13 195);
  --accent-content: oklch(1 0 0);
  --accent-wash: oklch(0.5 0.13 195 / 0.1);
  --accent-glow: oklch(0.16 0.012 265 / 0.18);

  --exclusive-500: oklch(0.48 0.18 350);
  --exclusive-600: oklch(0.42 0.18 350);
  --exclusive-content: oklch(1 0 0);
  --exclusive-wash: oklch(0.48 0.18 350 / 0.1);
  --exclusive-glow: oklch(0.16 0.012 265 / 0.18);

  --success: oklch(0.48 0.13 145);
  --success-wash: oklch(0.48 0.13 145 / 0.08);

  --cat-travel: oklch(0.42 0.15 210);
  --cat-travel-wash: oklch(0.42 0.15 210 / 0.08);
  --cat-social: oklch(0.46 0.18 340);
  --cat-social-wash: oklch(0.46 0.18 340 / 0.08);
  --cat-creative: oklch(0.42 0.16 300);
  --cat-creative-wash: oklch(0.42 0.16 300 / 0.08);
  --cat-adventure: oklch(0.4 0.13 130);
  --cat-adventure-wash: oklch(0.4 0.13 130 / 0.1);
  --cat-wellness: oklch(0.4 0.1 175);
  --cat-wellness-wash: oklch(0.4 0.1 175 / 0.09);
  --cat-learning: oklch(0.44 0.15 255);
  --cat-learning-wash: oklch(0.44 0.15 255 / 0.08);
}

@theme inline {
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
  --font-pixel: var(--font-press-start-2p);

  --color-surface: var(--surface);
  --color-surface-raised: var(--surface-raised);
  --color-ink: var(--ink-950);
  --color-ink-soft: var(--ink-700);
  --color-ink-muted: var(--ink-500);
  --color-border: var(--border);

  --color-accent: var(--accent-500);
  --color-accent-strong: var(--accent-600);
  --color-accent-content: var(--accent-content);
  --color-accent-wash: var(--accent-wash);

  --color-exclusive: var(--exclusive-500);
  --color-exclusive-strong: var(--exclusive-600);
  --color-exclusive-content: var(--exclusive-content);
  --color-exclusive-wash: var(--exclusive-wash);

  --color-success: var(--success);
  --color-success-wash: var(--success-wash);

  --color-cat-travel: var(--cat-travel);
  --color-cat-travel-wash: var(--cat-travel-wash);
  --color-cat-social: var(--cat-social);
  --color-cat-social-wash: var(--cat-social-wash);
  --color-cat-creative: var(--cat-creative);
  --color-cat-creative-wash: var(--cat-creative-wash);
  --color-cat-adventure: var(--cat-adventure);
  --color-cat-adventure-wash: var(--cat-adventure-wash);
  --color-cat-wellness: var(--cat-wellness);
  --color-cat-wellness-wash: var(--cat-wellness-wash);
  --color-cat-learning: var(--cat-learning);
  --color-cat-learning-wash: var(--cat-learning-wash);

  --radius-card: 0px;
  --radius-control: 0px;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
    scroll-behavior: auto !important;
  }
}

body {
  background: var(--surface);
  color: var(--ink-950);
  font-family: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
}

h1,
h2,
h3 {
  text-wrap: balance;
}

@keyframes fade-in-scale {
  from {
    opacity: 0;
    transform: scale(0.97);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes crossfade-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes glow-pulse-accent {
  0% {
    box-shadow: 0 0 0 0 var(--accent-glow);
  }
  35% {
    box-shadow: 0 0 20px 4px var(--accent-glow);
  }
  100% {
    box-shadow: 0 0 0 0 var(--accent-glow);
  }
}

@keyframes glow-pulse-exclusive {
  0% {
    box-shadow: 0 0 0 0 var(--exclusive-glow);
  }
  35% {
    box-shadow: 0 0 20px 4px var(--exclusive-glow);
  }
  100% {
    box-shadow: 0 0 0 0 var(--exclusive-glow);
  }
}

@keyframes screen-shake {
  0%,
  100% {
    transform: translate(0, 0);
  }
  20% {
    transform: translate(-4px, 2px);
  }
  40% {
    transform: translate(4px, -2px);
  }
  60% {
    transform: translate(-3px, 1px);
  }
  80% {
    transform: translate(3px, -1px);
  }
}

@keyframes screen-shake-big {
  0%,
  100% {
    transform: translate(0, 0);
  }
  15% {
    transform: translate(-6px, 3px);
  }
  30% {
    transform: translate(6px, -3px);
  }
  45% {
    transform: translate(-5px, 3px);
  }
  60% {
    transform: translate(5px, -2px);
  }
  75% {
    transform: translate(-3px, 1px);
  }
  90% {
    transform: translate(3px, -1px);
  }
}

@keyframes row-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
```

- [ ] **Step 2: Verify**

Run: `export PATH="/c/Program Files/nodejs:$PATH" && npx tsc --noEmit && npm run lint`
Expected: both clean. (The app will look broken/unstyled in spots until later tasks land — that's expected, this task only lands tokens.)

- [ ] **Step 3: Commit**

```bash
git add app/globals.css
git commit -m "feat: rewrite design tokens for retro-arcade direction"
```

---

### Task 2: `app/layout.tsx` — add pixel font, default dark theme

**Files:**
- Modify: `app/layout.tsx`

**Interfaces:**
- Consumes: Task 1's `--font-pixel` mapping (needs the `--font-press-start-2p` variable this task defines).
- Produces: `--font-press-start-2p` CSS variable (consumed by Task 1's `@theme inline` mapping); `data-theme="dark"` default attribute on `<html>` (consumed by Task 3's `useTheme` hook, which corrects it client-side if the stored preference is `"light"`).

- [ ] **Step 1: Replace the full contents of `app/layout.tsx`**

```tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono, Press_Start_2P } from "next/font/google";
import Nav from "@/components/Nav";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const pressStart2P = Press_Start_2P({
  variable: "--font-press-start-2p",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "SideQuest",
  description: "Cure your boredom, one quest at a time.",
};

export const viewport = {
  themeColor: "#13121e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${geistSans.variable} ${geistMono.variable} ${pressStart2P.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Nav />
        <main className="flex flex-1 flex-col items-center px-4 py-10">
          {children}
        </main>
      </body>
    </html>
  );
}
```

- [ ] **Step 2: Verify**

Run: `export PATH="/c/Program Files/nodejs:$PATH" && npx tsc --noEmit && npm run lint`
Expected: both clean.

- [ ] **Step 3: Commit**

```bash
git add app/layout.tsx
git commit -m "feat: load Press Start 2P and default to dark theme"
```

---

### Task 3: Theme persistence — `lib/storage.ts` additions + `hooks/useTheme.ts`

**Files:**
- Modify: `lib/storage.ts`
- Create: `hooks/useTheme.ts`

**Interfaces:**
- Consumes: nothing new (follows the existing `loadTeamId`/`saveTeamId`/`TEAM_KEY`/`TEAM_CHANGED_EVENT` pattern already in `lib/storage.ts`).
- Produces (consumed by Task 4's `Nav.tsx`): `useTheme(): { theme: "dark" | "light"; toggleTheme: () => void; loaded: boolean }`.

- [ ] **Step 1: Add theme storage functions to `lib/storage.ts`**

Insert after the existing `saveTeamId` function (before the final `export { ... }` line):

```ts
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
```

Then update the final export line to also include the new names:

```ts
export {
  COMPLETIONS_KEY,
  COMPLETIONS_CHANGED_EVENT,
  TEAM_KEY,
  TEAM_CHANGED_EVENT,
  THEME_KEY,
  THEME_CHANGED_EVENT,
};
```

- [ ] **Step 2: Create `hooks/useTheme.ts`**

```ts
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  loadTheme,
  saveTheme,
  Theme,
  THEME_KEY,
  THEME_CHANGED_EVENT,
} from "@/lib/storage";

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // localStorage and <html> are unavailable/unreliable during SSR;
    // the real preference can only be read and applied client-side.
    const initial = loadTheme();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
    setLoaded(true);

    function refresh() {
      const current = loadTheme();
      setTheme(current);
      document.documentElement.setAttribute("data-theme", current);
    }
    function onStorage(e: StorageEvent) {
      if (e.key === THEME_KEY) refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(THEME_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(THEME_CHANGED_EVENT, refresh);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    saveTheme(next);
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
  }, [theme]);

  return { theme, toggleTheme, loaded };
}
```

- [ ] **Step 3: Verify**

Run: `export PATH="/c/Program Files/nodejs:$PATH" && npx tsc --noEmit && npm run lint`
Expected: both clean.

- [ ] **Step 4: Commit**

```bash
git add lib/storage.ts hooks/useTheme.ts
git commit -m "feat: add persisted light/dark theme toggle"
```

---

### Task 4: `components/Nav.tsx` — restyle + theme toggle

**Files:**
- Modify: `components/Nav.tsx`

**Interfaces:**
- Consumes: Task 3's `useTheme()`; Task 1's `glow-pulse-accent` keyframe and `font-pixel`/`border-*`/`bg-accent-wash`/`text-accent` tokens.
- Produces: nothing consumed by later tasks (leaf UI).

- [ ] **Step 1: Replace the full contents of `components/Nav.tsx`**

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePoints } from "@/hooks/usePoints";
import { useTheme } from "@/hooks/useTheme";

const LINKS = [
  { href: "/", label: "Quest" },
  { href: "/browse", label: "Browse" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/teams", label: "Teams" },
];

export default function Nav() {
  const pathname = usePathname();
  const { totalPoints, loaded } = usePoints();
  const { theme, toggleTheme, loaded: themeLoaded } = useTheme();
  const [pulseKey, setPulseKey] = useState(0);
  const prevPoints = useRef(totalPoints);

  useEffect(() => {
    if (loaded && totalPoints !== prevPoints.current) {
      setPulseKey((k) => k + 1);
    }
    prevPoints.current = totalPoints;
  }, [totalPoints, loaded]);

  return (
    <header className="border-b-4 border-border bg-surface">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <span className="font-pixel text-[11px] tracking-wide text-ink">SideQuest</span>
        <nav className="flex flex-wrap items-center gap-4">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-1 py-0.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                  active
                    ? "border-b-2 border-accent text-accent"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={toggleTheme}
            disabled={!themeLoaded}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="border-2 border-border px-2 py-1 text-xs text-ink transition-colors duration-150 hover:bg-accent-wash focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            {theme === "dark" ? "☀" : "🌙"}
          </button>
          <span
            key={pulseKey}
            className={`whitespace-nowrap border-2 border-accent bg-accent-wash px-3 py-1.5 font-pixel text-[11px] tabular-nums text-accent ${
              pulseKey > 0 ? "animate-[glow-pulse-accent_450ms_ease-out_both]" : ""
            }`}
          >
            {loaded ? totalPoints : 0} pts
          </span>
        </nav>
      </div>
    </header>
  );
}
```

- [ ] **Step 2: Verify**

Run: `export PATH="/c/Program Files/nodejs:$PATH" && npx tsc --noEmit && npm run lint`
Expected: both clean.

- [ ] **Step 3: Commit**

```bash
git add components/Nav.tsx
git commit -m "feat: restyle Nav for retro-arcade direction, add theme toggle"
```

---

### Task 5: `components/QuestCard.tsx` — blocky chrome, hard-shadow buttons, screen-shake

**Files:**
- Modify: `components/QuestCard.tsx`

**Interfaces:**
- Consumes: Task 1's `border-cat-*`/`bg-cat-*-wash`/`text-cat-*`, `border-exclusive`/`bg-exclusive-wash`/`text-exclusive`, `border-success`/`bg-success-wash`/`text-success`, `font-pixel`, `--ink-950` (used directly in an inline `shadow-[...]` arbitrary value), and the `screen-shake`/`screen-shake-big` keyframes (applied via inline `style`, not a Tailwind class — see note below).
- Produces: unchanged `QuestCardProps` shape (`quest`, `onComplete`, `onSkip?`, `justCompleted`, `tier?`, `awardedPoints?`, `locked?`, `compact?`) — no signature change, so `app/page.tsx` and `app/browse/page.tsx` keep compiling unchanged until their own tasks retone them.

- [ ] **Step 1: Replace the full contents of `components/QuestCard.tsx`**

The completion shake uses an inline `style.animation` rather than a second `animate-[...]` Tailwind class, because the card already carries a static `animate-[crossfade-in...]` class for its mount entrance — two different `animate-[...]` utility classes on one element would both target the CSS `animation` property and only one would win unpredictably. Inline `style` cleanly overrides the class-based animation only when a shake is actually playing; `crossfade-in` has already finished playing (it's a one-shot "both" fill-mode entrance) by the time a completion can occur, so there's no visible conflict.

```tsx
import { Quest, QuestTier } from "@/lib/types";

const CATEGORY_STYLE: Record<Quest["category"], { emoji: string; classes: string }> = {
  travel: { emoji: "✈️", classes: "border-cat-travel bg-cat-travel-wash text-cat-travel" },
  social: { emoji: "👥", classes: "border-cat-social bg-cat-social-wash text-cat-social" },
  creative: { emoji: "🎨", classes: "border-cat-creative bg-cat-creative-wash text-cat-creative" },
  adventure: { emoji: "🧭", classes: "border-cat-adventure bg-cat-adventure-wash text-cat-adventure" },
  wellness: { emoji: "🌿", classes: "border-cat-wellness bg-cat-wellness-wash text-cat-wellness" },
  learning: { emoji: "📚", classes: "border-cat-learning bg-cat-learning-wash text-cat-learning" },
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
  const isExclusive = tier !== "regular";
  const shakeStyle = justCompleted
    ? {
        animation: isExclusive
          ? "screen-shake-big 350ms ease-out both"
          : "screen-shake 250ms ease-out both",
      }
    : undefined;

  return (
    <div
      style={shakeStyle}
      className={`w-full ${compact ? "" : "max-w-md"} animate-[crossfade-in_250ms_cubic-bezier(0.16,1,0.3,1)_both] border-4 border-border bg-surface-raised ${compact ? "p-4" : "p-6"}`}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`border-2 px-2 py-1 text-xs font-semibold ${category.classes}`}>
            {category.emoji} {quest.category}
          </span>
          {tierLabel ? (
            <span className="border-2 border-exclusive bg-exclusive-wash px-2 py-1 text-xs font-semibold text-exclusive">
              {tierLabel}
            </span>
          ) : null}
        </div>
        <span
          className={`whitespace-nowrap font-pixel text-[11px] tabular-nums ${
            isExclusive ? "text-exclusive" : "text-accent"
          }`}
        >
          {awardedPoints} pts
        </span>
      </div>

      <h2 className="mb-2 text-xl font-bold text-ink">{quest.title}</h2>
      <p className="mb-6 text-sm text-ink-muted">{quest.description}</p>

      {justCompleted ? (
        <div className="animate-[fade-in-scale_200ms_cubic-bezier(0.16,1,0.3,1)_both] border-2 border-success bg-success-wash px-4 py-3 text-center text-sm font-semibold text-success">
          Quest complete! +{awardedPoints} pts
        </div>
      ) : locked ? (
        <div className="border-2 border-border px-4 py-2 text-center text-sm font-semibold text-ink-muted">
          {LOCKED_LABEL[tier]}
        </div>
      ) : (
        <div className="flex gap-3">
          <button
            onClick={onComplete}
            className="flex-1 border-2 border-border bg-accent px-4 py-2 text-sm font-semibold text-accent-content shadow-[3px_3px_0_var(--ink-950)] transition-transform duration-150 hover:bg-accent-strong active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised"
          >
            Complete
          </button>
          {onSkip ? (
            <button
              onClick={onSkip}
              className="flex-1 border-2 border-border bg-surface-raised px-4 py-2 text-sm font-semibold text-ink shadow-[3px_3px_0_var(--ink-950)] transition-transform duration-150 hover:bg-accent-wash active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised"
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

- [ ] **Step 2: Verify**

Run: `export PATH="/c/Program Files/nodejs:$PATH" && npx tsc --noEmit && npm run lint`
Expected: both clean.

- [ ] **Step 3: Commit**

```bash
git add components/QuestCard.tsx
git commit -m "feat: restyle QuestCard with blocky chrome and screen-shake"
```

---

### Task 6: `components/LeaderboardList.tsx` + `components/TeamLeaderboardList.tsx` — chunky rows

**Files:**
- Modify: `components/LeaderboardList.tsx`
- Modify: `components/TeamLeaderboardList.tsx`

**Interfaces:**
- Consumes: Task 1's tokens only (thicker border utilities). No prop/type changes to either component.
- Produces: nothing consumed by later tasks.

- [ ] **Step 1: Update `components/LeaderboardList.tsx`**

Change the `<ol>` className on line 9 from:

```tsx
      className="w-full max-w-md divide-y divide-border overflow-hidden rounded-card border border-border bg-surface-raised"
```

to:

```tsx
      className="w-full max-w-md divide-y-2 divide-border overflow-hidden rounded-card border-4 border-border bg-surface-raised"
```

No other lines change. Full file after the edit:

```tsx
import { Player } from "@/lib/types";

interface LeaderboardListProps {
  players: Player[];
}

export default function LeaderboardList({ players }: LeaderboardListProps) {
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
          <span className="text-xl">{player.avatar}</span>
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

- [ ] **Step 2: Update `components/TeamLeaderboardList.tsx`**

Change the `<ol>` className on line 9 the same way. Full file after the edit:

```tsx
import { TeamStanding } from "@/lib/teamLeaderboard";

interface TeamLeaderboardListProps {
  teams: TeamStanding[];
}

export default function TeamLeaderboardList({ teams }: TeamLeaderboardListProps) {
  return (
    <ol className="w-full max-w-md divide-y-2 divide-border overflow-hidden rounded-card border-4 border-border bg-surface-raised">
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

- [ ] **Step 3: Verify**

Run: `export PATH="/c/Program Files/nodejs:$PATH" && npx tsc --noEmit && npm run lint`
Expected: both clean.

- [ ] **Step 4: Commit**

```bash
git add components/LeaderboardList.tsx components/TeamLeaderboardList.tsx
git commit -m "feat: thicken leaderboard/team row borders for retro chrome"
```

---

### Task 7: `app/page.tsx` + `app/leaderboard/page.tsx` — retone headings and skeletons

**Files:**
- Modify: `app/page.tsx`
- Modify: `app/leaderboard/page.tsx`

**Interfaces:**
- Consumes: Task 1's tokens; Task 5's unchanged `QuestCard` props; Task 6's unchanged `LeaderboardList` props.
- Produces: nothing consumed by later tasks.

- [ ] **Step 1: Update `app/page.tsx` skeleton border only**

Home's `h1` (`"Bored? Here's your quest."`) stays in Geist Sans per the Global Constraints note — it's a full sentence, not a short label. Only the skeleton's border thickens. Change line 54 from:

```tsx
        <div className="h-64 w-full max-w-md animate-pulse rounded-card border border-border bg-surface-raised" />
```

to:

```tsx
        <div className="h-64 w-full max-w-md animate-pulse rounded-card border-4 border-border bg-surface-raised" />
```

Full file after the edit:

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
        <div className="h-64 w-full max-w-md animate-pulse rounded-card border-4 border-border bg-surface-raised" />
      )}
    </div>
  );
}
```

- [ ] **Step 2: Update `app/leaderboard/page.tsx`**

`h1` gets the pixel treatment (short title); skeleton border thickens. Full file after the edit:

```tsx
"use client";

import LeaderboardList from "@/components/LeaderboardList";
import { getLeaderboard } from "@/lib/leaderboard";
import { usePoints } from "@/hooks/usePoints";

export default function LeaderboardPage() {
  const { totalPoints, loaded } = usePoints();
  const players = getLeaderboard(totalPoints);

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="font-pixel text-base tracking-wide text-ink">Leaderboard</h1>
        <p className="mt-1 text-sm text-ink-muted">
          See how you stack up against everyone else.
        </p>
      </div>

      {loaded ? (
        <LeaderboardList players={players} />
      ) : (
        <div className="h-64 w-full max-w-md animate-pulse rounded-card border-4 border-border bg-surface-raised" />
      )}
    </div>
  );
}
```

- [ ] **Step 3: Verify**

Run: `export PATH="/c/Program Files/nodejs:$PATH" && npx tsc --noEmit && npm run lint`
Expected: both clean.

- [ ] **Step 4: Commit**

```bash
git add app/page.tsx app/leaderboard/page.tsx
git commit -m "feat: retone Home and Leaderboard pages onto retro-arcade tokens"
```

---

### Task 8: `app/browse/page.tsx` — heading, blocky pixel filter chips, skeleton

**Files:**
- Modify: `app/browse/page.tsx`

**Interfaces:**
- Consumes: Task 1's tokens; Task 5's unchanged `QuestCard` props.
- Produces: nothing consumed by later tasks.

- [ ] **Step 1: Replace the full contents of `app/browse/page.tsx`**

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
        <h1 className="font-pixel text-base tracking-wide text-ink">Browse quests</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Everything live today, including today&apos;s and this week&apos;s exclusives.
        </p>
      </div>

      <div className="flex w-full max-w-3xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategory("all")}
            className={`border-2 border-border px-3 py-1 font-pixel text-[9px] tracking-wide transition-colors duration-150 ${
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
              className={`border-2 border-border px-3 py-1 font-pixel text-[9px] uppercase tracking-wide transition-colors duration-150 ${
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
          className="border-2 border-border px-3 py-1 font-pixel text-[9px] tracking-wide text-ink-muted hover:text-ink"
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
        <div className="h-64 w-full max-w-3xl animate-pulse rounded-card border-4 border-border bg-surface-raised" />
      )}
    </div>
  );
}
```

Note: category chip labels went from Tailwind's `capitalize` to `uppercase` — Press Start 2P has no lowercase/uppercase distinction worth preserving at this size, and uppercase reads more clearly as a retro label at 9px.

- [ ] **Step 2: Verify**

Run: `export PATH="/c/Program Files/nodejs:$PATH" && npx tsc --noEmit && npm run lint`
Expected: both clean.

- [ ] **Step 3: Commit**

```bash
git add app/browse/page.tsx
git commit -m "feat: retone Browse page onto retro-arcade tokens"
```

---

### Task 9: `app/teams/page.tsx` — heading, blocky team-picker cards, skeleton

**Files:**
- Modify: `app/teams/page.tsx`

**Interfaces:**
- Consumes: Task 1's tokens; Task 6's unchanged `TeamLeaderboardList` props.
- Produces: nothing consumed by later tasks.

- [ ] **Step 1: Replace the full contents of `app/teams/page.tsx`**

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
        <h1 className="font-pixel text-base tracking-wide text-ink">Teams</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Pick a team. Your points count toward its total.
        </p>
      </div>

      <div className="grid w-full max-w-md grid-cols-2 gap-3">
        {TEAMS.map((team) => (
          <button
            key={team.id}
            onClick={() => selectTeam(team.id)}
            className={`rounded-card border-4 p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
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
        <div className="h-48 w-full max-w-md animate-pulse rounded-card border-4 border-border bg-surface-raised" />
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify**

Run: `export PATH="/c/Program Files/nodejs:$PATH" && npx tsc --noEmit && npm run lint`
Expected: both clean.

- [ ] **Step 3: Commit**

```bash
git add app/teams/page.tsx
git commit -m "feat: retone Teams page onto retro-arcade tokens"
```

---

### Task 10: Full in-browser verification pass

**Files:** none (verification only).

**Interfaces:** N/A.

- [ ] **Step 1: Start the dev server**

Run (background): `export PATH="/c/Program Files/nodejs:$PATH" && npm run dev`

- [ ] **Step 2: Verify dark-is-default and the theme toggle**

Using the browser tools, load `/` and confirm the app renders the dark neon palette regardless of OS color-scheme setting. Click the theme toggle in `Nav`; confirm it flips to the flat/matte light variant (no glow shadows) and that the choice survives a page reload (persisted via `localStorage`).

- [ ] **Step 3: Verify category and tier colors**

On `/browse`, confirm all six category badges are visually distinguishable from each other and from the two accent neons (cyan/magenta) on the dark background, and still legible (not washed out) in light mode.

- [ ] **Step 4: Verify pixel-font sizing**

Check `Nav`'s points pill and `QuestCard`'s points badge at a realistic multi-digit point total (complete a few quests first) — confirm the pixel font doesn't overflow, clip, or wrap awkwardly.

- [ ] **Step 5: Verify motion**

Complete a regular quest on `/`: confirm the points pill glow-pulses and the card does a small screen-shake. Complete a daily or weekly exclusive on `/browse`: confirm the shake is visibly larger and the card locks into its "Completed today/this week" state afterward.

- [ ] **Step 6: Verify reduced motion**

Using Chrome DevTools rendering emulation, enable "prefers-reduced-motion: reduce" and repeat Step 5 — confirm the glow-pulse and screen-shake both collapse to instant/no motion, matching the existing entrance-animation behavior.

- [ ] **Step 7: Spot-check contrast**

Using DevTools' contrast checker, spot-check neon-text-on-dark-surface pairs (points badges, tier badges) and the light-mode flat equivalents.

- [ ] **Step 8: Stop the dev server**

Stop the background dev server task once verification is complete.
