import { describe, expect, it } from "vitest";
import { getAllTeams, TEAMS } from "./teams";
import { Team, TeamMember } from "./types";

describe("getAllTeams", () => {
  it("returns the 4 presets with empty members when there are no custom teams or members", () => {
    const teams = getAllTeams([], {});
    expect(teams).toHaveLength(4);
    expect(teams.every((t) => t.members.length === 0)).toBe(true);
    expect(teams.every((t) => t.isCustom === false)).toBe(true);
  });

  it("appends custom teams", () => {
    const custom: Team = {
      id: "team-custom-1",
      name: "Rockets",
      emoji: "🚀",
      basePoints: 0,
      isCustom: true,
      members: [],
    };
    const teams = getAllTeams([custom], {});
    expect(teams).toHaveLength(TEAMS.length + 1);
    expect(teams.find((t) => t.id === "team-custom-1")?.isCustom).toBe(true);
  });

  it("joins member-map entries onto the matching team only", () => {
    const member: TeamMember = {
      id: "member-1",
      name: "Jamie",
      emoji: "🦦",
      initialPoints: 20,
      pointsPerHour: 1,
      joinedAt: "2026-07-20T00:00:00.000Z",
    };
    const teams = getAllTeams([], { "team-otters": [member] });
    const otters = teams.find((t) => t.id === "team-otters")!;
    const comets = teams.find((t) => t.id === "team-comets")!;
    expect(otters.members).toEqual([member]);
    expect(comets.members).toEqual([]);
  });
});
