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
  const standings = loaded ? getTeamLeaderboard(TEAMS, teamId, totalPoints, new Date()) : [];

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
