import { describe, expect, it } from "vitest";
import { getTeamLeaderboard } from "./teamLeaderboard";
import { getAllTeams } from "./teams";
import { Team, TeamMember } from "./types";

const NOW = new Date("2026-07-21T12:00:00.000Z");

const OTTERS_MEMBER: TeamMember = {
  id: "member-test-1",
  name: "Jamie",
  emoji: "🦦",
  initialPoints: 23,
  pointsPerHour: 3.1788730376865715,
  joinedAt: "2026-07-21T02:00:00.000Z", // 10h before NOW -> contribution 55
};

describe("getTeamLeaderboard", () => {
  it("adds the current team's points, base, and member contributions", () => {
    const teams = getAllTeams([], { "team-otters": [OTTERS_MEMBER] });
    const standings = getTeamLeaderboard(teams, "team-otters", 50, NOW);
    const otters = standings.find((t) => t.id === "team-otters")!;
    expect(otters.totalPoints).toBe(270); // 165 base + 55 member + 50 yours
    expect(otters.isCurrentTeam).toBe(true);
  });

  it("leaves other teams at their base points when they have no members", () => {
    const teams = getAllTeams([], { "team-otters": [OTTERS_MEMBER] });
    const standings = getTeamLeaderboard(teams, "team-otters", 50, NOW);
    const comets = standings.find((t) => t.id === "team-comets")!;
    expect(comets.totalPoints).toBe(210);
    expect(comets.isCurrentTeam).toBe(false);
  });

  it("sorts by total points descending", () => {
    const teams = getAllTeams([], { "team-otters": [OTTERS_MEMBER] });
    const standings = getTeamLeaderboard(teams, "team-otters", 50, NOW);
    expect(standings.map((t) => t.id)).toEqual([
      "team-otters",
      "team-comets",
      "team-foxes",
      "team-owls",
    ]);
  });

  it("returns every team even with zero contribution", () => {
    const teams = getAllTeams([], {});
    const standings = getTeamLeaderboard(teams, "team-owls", 0, NOW);
    expect(standings).toHaveLength(4);
  });

  it("includes custom teams in the standings", () => {
    const custom: Team = {
      id: "team-custom-1",
      name: "Rockets",
      emoji: "🚀",
      basePoints: 0,
      isCustom: true,
      members: [],
    };
    const teams = getAllTeams([custom], {});
    const standings = getTeamLeaderboard(teams, "team-otters", 0, NOW);
    expect(standings.map((t) => t.id)).toContain("team-custom-1");
  });
});
