import { Team } from "./types";
import { memberContribution } from "./teamMembers";

export interface TeamStanding extends Team {
  totalPoints: number;
  isCurrentTeam: boolean;
}

export function getTeamLeaderboard(
  teams: Team[],
  currentTeamId: string,
  yourPoints: number,
  now: Date
): TeamStanding[] {
  return teams
    .map((team) => {
      const membersTotal = team.members.reduce(
        (sum, member) => sum + memberContribution(member, now),
        0
      );
      const isCurrentTeam = team.id === currentTeamId;
      return {
        ...team,
        totalPoints: team.basePoints + membersTotal + (isCurrentTeam ? yourPoints : 0),
        isCurrentTeam,
      };
    })
    .sort((a, b) => b.totalPoints - a.totalPoints);
}
