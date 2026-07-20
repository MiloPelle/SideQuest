import { TEAMS } from "./teams";
import { Team } from "./types";

export interface TeamStanding extends Team {
  totalPoints: number;
  isCurrentTeam: boolean;
}

export function getTeamLeaderboard(currentTeamId: string, yourPoints: number): TeamStanding[] {
  return TEAMS.map((team) => ({
    ...team,
    totalPoints: team.basePoints + (team.id === currentTeamId ? yourPoints : 0),
    isCurrentTeam: team.id === currentTeamId,
  })).sort((a, b) => b.totalPoints - a.totalPoints);
}
