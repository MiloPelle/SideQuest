import { MOCK_PLAYERS } from "./players";
import { Player } from "./types";

const YOU_ID = "you";

export function getLeaderboard(yourPoints: number): Player[] {
  const you: Player = {
    id: YOU_ID,
    name: "You",
    avatar: "⭐",
    points: yourPoints,
    isCurrentUser: true,
  };

  return [...MOCK_PLAYERS, you].sort((a, b) => b.points - a.points);
}
