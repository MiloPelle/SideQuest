import { describe, expect, it } from "vitest";
import { getLeaderboard } from "./leaderboard";

describe("getLeaderboard", () => {
  it("includes the current player with the given name and points, no avatar", () => {
    const players = getLeaderboard(50, "Alex");
    const you = players.find((p) => p.isCurrentUser);
    expect(you).toBeDefined();
    expect(you!.name).toBe("Alex");
    expect(you!.points).toBe(50);
    expect(you!.avatar).toBeUndefined();
  });

  it("sorts players by points descending", () => {
    const players = getLeaderboard(1000, "Alex");
    expect(players[0].isCurrentUser).toBe(true);
    expect(players[0].points).toBe(1000);
  });

  it("places the current player among mock players by points", () => {
    // Mock players: Jordan(145), Sam(90), Riley(60), Casey(25)
    const players = getLeaderboard(70, "Alex");
    expect(players.map((p) => p.name)).toEqual(["Jordan", "Sam", "Alex", "Riley", "Casey"]);
  });
});
