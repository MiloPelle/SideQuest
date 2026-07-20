import { Team } from "./types";

export const TEAMS: Team[] = [
  { id: "team-comets", name: "Comets", emoji: "☄️", basePoints: 210 },
  { id: "team-otters", name: "Otters", emoji: "🦦", basePoints: 165 },
  { id: "team-foxes", name: "Foxes", emoji: "🦊", basePoints: 130 },
  { id: "team-owls", name: "Owls", emoji: "🦉", basePoints: 95 },
];

export const DEFAULT_TEAM_ID = TEAMS[0].id;
