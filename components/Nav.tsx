"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePoints } from "@/hooks/usePoints";

const LINKS = [
  { href: "/", label: "Quest" },
  { href: "/browse", label: "Browse" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/teams", label: "Teams" },
];

export default function Nav() {
  const pathname = usePathname();
  const { totalPoints, loaded } = usePoints();
  const [pulseKey, setPulseKey] = useState(0);
  const prevPoints = useRef(totalPoints);

  useEffect(() => {
    if (loaded && totalPoints !== prevPoints.current) {
      setPulseKey((k) => k + 1);
    }
    prevPoints.current = totalPoints;
  }, [totalPoints, loaded]);

  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
        <span className="text-lg font-bold tracking-tight text-ink">SideQuest</span>
        <nav className="flex items-center gap-4">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-control px-1 py-0.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                  active
                    ? "text-accent underline decoration-2 underline-offset-4"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <span
            key={pulseKey}
            className={`rounded-full bg-accent-wash px-3 py-1 font-mono text-sm font-semibold tabular-nums text-accent ${
              pulseKey > 0 ? "animate-[pulse-once_320ms_cubic-bezier(0.16,1,0.3,1)_both]" : ""
            }`}
          >
            {loaded ? totalPoints : 0} pts
          </span>
        </nav>
      </div>
    </header>
  );
}
