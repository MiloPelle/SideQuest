import { describe, expect, it } from "vitest";
import { getTeamLeaderboard } from "./teamLeaderboard";
import { TEAMS } from "./teams";

describe("getTeamLeaderboard", () => {
  it("adds the current team's points to its base and marks it current", () => {
    const standings = getTeamLeaderboard("team-otters", 50);
    const otters = standings.find((t) => t.id === "team-otters")!;
    expect(otters.totalPoints).toBe(215);
    expect(otters.isCurrentTeam).toBe(true);
  });

  it("leaves other teams at their base points", () => {
    const standings = getTeamLeaderboard("team-otters", 50);
    const comets = standings.find((t) => t.id === "team-comets")!;
    expect(comets.totalPoints).toBe(210);
    expect(comets.isCurrentTeam).toBe(false);
  });

  it("sorts by total points descending", () => {
    const standings = getTeamLeaderboard("team-otters", 50);
    expect(standings.map((t) => t.id)).toEqual([
      "team-otters",
      "team-comets",
      "team-foxes",
      "team-owls",
    ]);
  });

  it("returns every team even with zero contribution", () => {
    const standings = getTeamLeaderboard("team-owls", 0);
    expect(standings).toHaveLength(TEAMS.length);
  });
});
