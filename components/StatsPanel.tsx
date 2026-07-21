import Link from "next/link";
import { Player, Team } from "@/lib/types";
import { LevelInfo } from "@/lib/leveling";

interface StatsPanelProps {
  players: Player[];
  team: Team | undefined;
  levelInfo: LevelInfo;
}

export default function StatsPanel({ players, team, levelInfo }: StatsPanelProps) {
  const rank = players.findIndex((p) => p.isCurrentUser) + 1;
  const you = players.find((p) => p.isCurrentUser)!;
  const above = rank > 1 ? players[rank - 2] : null;
  const distance = above ? above.points - you.points : 0;

  return (
    <div className="grid w-full max-w-md grid-cols-2 gap-3">
      <div className="border-4 border-border bg-surface-raised p-4 text-center">
        <p className="text-xs font-semibold uppercase text-ink-muted">Rank</p>
        <p className="font-pixel text-sm text-accent">
          #{rank} of {players.length}
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          {above ? `${distance} pts to #${rank - 1}` : "You're #1!"}
        </p>
      </div>

      <Link
        href="/teams"
        className="border-4 border-border bg-surface-raised p-4 text-center transition-colors duration-150 hover:bg-accent-wash"
      >
        <p className="text-xs font-semibold uppercase text-ink-muted">Team</p>
        <p className="font-pixel text-sm text-ink">{team ? `${team.emoji} ${team.name}` : "No team"}</p>
      </Link>

      <div className="col-span-2 border-4 border-border bg-surface-raised p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase text-ink-muted">
            Level {levelInfo.level} · {levelInfo.title}
          </p>
          <p className="text-xs font-semibold text-ink-muted">{levelInfo.progress}/100</p>
        </div>
        <div className="mt-2 h-3 w-full border-2 border-border bg-surface">
          <div className="h-full bg-accent" style={{ width: `${levelInfo.progress}%` }} />
        </div>
      </div>
    </div>
  );
}
