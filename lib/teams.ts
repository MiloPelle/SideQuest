import { Team, TeamMember } from "./types";

export const TEAMS: Team[] = [
  { id: "team-comets", name: "Comets", emoji: "☄️", basePoints: 210, isCustom: false, members: [] },
  { id: "team-otters", name: "Otters", emoji: "🦦", basePoints: 165, isCustom: false, members: [] },
  { id: "team-foxes", name: "Foxes", emoji: "🦊", basePoints: 130, isCustom: false, members: [] },
  { id: "team-owls", name: "Owls", emoji: "🦉", basePoints: 95, isCustom: false, members: [] },
];

export const DEFAULT_TEAM_ID = TEAMS[0].id;

export function getAllTeams(
  customTeams: Team[],
  memberMap: Record<string, TeamMember[]>
): Team[] {
  const withMembers = (team: Team): Team => ({
    ...team,
    members: memberMap[team.id] ?? [],
  });
  return [...TEAMS.map(withMembers), ...customTeams.map(withMembers)];
}
