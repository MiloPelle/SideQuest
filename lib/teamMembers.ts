import { TeamMember } from "./types";
import { seededFloat } from "./seededRandom";

const MIN_INITIAL_POINTS = 15;
const MAX_INITIAL_POINTS = 60;
const MIN_POINTS_PER_HOUR = 0.5;
const MAX_POINTS_PER_HOUR = 4;

export function createTeamMember(
  id: string,
  name: string,
  emoji: string,
  joinedAt: string
): TeamMember {
  return {
    id,
    name,
    emoji,
    initialPoints: Math.round(
      seededFloat(`${id}:initial`, MIN_INITIAL_POINTS, MAX_INITIAL_POINTS)
    ),
    pointsPerHour: seededFloat(`${id}:rate`, MIN_POINTS_PER_HOUR, MAX_POINTS_PER_HOUR),
    joinedAt,
  };
}

export function memberContribution(member: TeamMember, now: Date): number {
  const hoursElapsed =
    (now.getTime() - new Date(member.joinedAt).getTime()) / (60 * 60 * 1000);
  return Math.round(member.initialPoints + member.pointsPerHour * Math.max(0, hoursElapsed));
}
