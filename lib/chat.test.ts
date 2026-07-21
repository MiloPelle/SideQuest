import { describe, expect, it } from "vitest";
import { getChatFeed, getSyntheticActivity } from "./chat";
import { ChatMessage, TeamMember } from "./types";

const MEMBER: TeamMember = {
  id: "member-test-1",
  name: "Jamie",
  emoji: "🦦",
  initialPoints: 23,
  pointsPerHour: 3.1788730376865715,
  joinedAt: "2026-07-20T00:00:00.000Z",
};
const NOW = new Date("2026-07-21T12:00:00.000Z"); // 36h elapsed -> 5 entries (capped)

describe("getSyntheticActivity", () => {
  it("caps at 5 entries regardless of elapsed time", () => {
    const entries = getSyntheticActivity(MEMBER, NOW);
    expect(entries).toHaveLength(5);
  });

  it("produces the known first entry for this member/now pair", () => {
    const entries = getSyntheticActivity(MEMBER, NOW);
    expect(entries[0]).toEqual({
      id: "member-test-1:activity:0",
      author: "Jamie",
      text: "Jamie knocked out a quest (+13 pts)",
      sentAt: "2026-07-21T07:30:01.113Z",
      kind: "activity",
    });
  });

  it("is deterministic across repeated calls", () => {
    const first = getSyntheticActivity(MEMBER, NOW);
    const second = getSyntheticActivity(MEMBER, NOW);
    expect(second).toEqual(first);
  });

  it("produces no entries when the member just joined", () => {
    const justJoined: TeamMember = { ...MEMBER, joinedAt: NOW.toISOString() };
    expect(getSyntheticActivity(justJoined, NOW)).toHaveLength(0);
  });
});

describe("getChatFeed", () => {
  it("combines real messages and synthetic activity, sorted by time", () => {
    const messages: ChatMessage[] = [
      { id: "chat-1", teamId: "team-otters", text: "hi team", sentAt: "2026-07-20T12:00:00.000Z" },
    ];
    const feed = getChatFeed(messages, [MEMBER], NOW, "Alex");
    expect(feed).toHaveLength(6); // 1 real + 5 synthetic
    expect(feed.find((e) => e.id === "chat-1")).toEqual({
      id: "chat-1",
      author: "Alex",
      text: "hi team",
      sentAt: "2026-07-20T12:00:00.000Z",
      kind: "message",
    });
    const sortedTimes = feed.map((e) => new Date(e.sentAt).getTime());
    expect(sortedTimes).toEqual([...sortedTimes].sort((a, b) => a - b));
  });

  it("returns only real messages when there are no members", () => {
    const messages: ChatMessage[] = [
      { id: "chat-1", teamId: "team-otters", text: "hi team", sentAt: "2026-07-20T12:00:00.000Z" },
    ];
    expect(getChatFeed(messages, [], NOW, "Alex")).toHaveLength(1);
  });
});
