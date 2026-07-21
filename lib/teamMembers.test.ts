import { describe, expect, it } from "vitest";
import { createTeamMember, memberContribution } from "./teamMembers";

describe("createTeamMember", () => {
  it("seeds deterministic initialPoints and pointsPerHour from the id", () => {
    const member = createTeamMember("member-test-1", "Jamie", "🦦", "2026-07-21T02:00:00.000Z");
    expect(member.initialPoints).toBe(23);
    expect(member.pointsPerHour).toBeCloseTo(3.1788730376865715, 10);
  });

  it("is deterministic for the same id", () => {
    const a = createTeamMember("member-test-1", "Jamie", "🦦", "2026-07-21T02:00:00.000Z");
    const b = createTeamMember("member-test-1", "Jamie", "🦦", "2026-07-21T02:00:00.000Z");
    expect(a).toEqual(b);
  });

  it("differs across different ids", () => {
    const a = createTeamMember("member-test-1", "Jamie", "🦦", "2026-07-21T02:00:00.000Z");
    const b = createTeamMember("member-test-2", "Sam", "🦊", "2026-07-21T02:00:00.000Z");
    expect(a.initialPoints).not.toBe(b.initialPoints);
  });
});

describe("memberContribution", () => {
  const member = createTeamMember("member-test-1", "Jamie", "🦦", "2026-07-21T02:00:00.000Z");

  it("equals initialPoints at zero elapsed time", () => {
    expect(memberContribution(member, new Date("2026-07-21T02:00:00.000Z"))).toBe(23);
  });

  it("grows with elapsed hours", () => {
    expect(memberContribution(member, new Date("2026-07-21T12:00:00.000Z"))).toBe(55);
  });

  it("grows further over more elapsed hours", () => {
    expect(memberContribution(member, new Date("2026-07-25T06:00:00.000Z"))).toBe(341);
  });

  it("never goes negative even if 'now' is before joinedAt", () => {
    expect(memberContribution(member, new Date("2026-07-20T00:00:00.000Z"))).toBe(23);
  });
});
