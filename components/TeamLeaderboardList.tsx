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
