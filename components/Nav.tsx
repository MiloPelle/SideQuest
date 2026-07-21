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
  { href: "/profile", label: "Profile" },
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
            {theme === "dark" ? "☀️" : "🌙"}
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
