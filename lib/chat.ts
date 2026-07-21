import { ChatMessage, TeamMember } from "./types";
import { seededFloat } from "./seededRandom";

export interface ChatFeedEntry {
  id: string;
  author: string;
  text: string;
  sentAt: string;
  kind: "message" | "activity";
}

const ACTIVITY_VERBS = [
  "completed a quest",
  "crushed a quest",
  "knocked out a quest",
  "finished a quest",
  "wrapped up a quest",
];

const MAX_ACTIVITY_ENTRIES = 5;
const ACTIVITY_INTERVAL_MS = 6 * 60 * 60 * 1000;

export function getSyntheticActivity(member: TeamMember, now: Date): ChatFeedEntry[] {
  const joinedMs = new Date(member.joinedAt).getTime();
  const elapsedMs = Math.max(0, now.getTime() - joinedMs);
  const count = Math.min(MAX_ACTIVITY_ENTRIES, Math.floor(elapsedMs / ACTIVITY_INTERVAL_MS));

  const entries: ChatFeedEntry[] = [];
  for (let i = 0; i < count; i++) {
    const seed = `${member.id}:activity:${i}`;
    const offsetRatio = seededFloat(`${seed}:offset`, 0, 1);
    const verbIndex = Math.floor(seededFloat(`${seed}:verb`, 0, ACTIVITY_VERBS.length));
    const points = Math.round(seededFloat(`${seed}:points`, 8, 35));
    entries.push({
      id: seed,
      author: member.name,
      text: `${member.name} ${ACTIVITY_VERBS[verbIndex]} (+${points} pts)`,
      sentAt: new Date(joinedMs + offsetRatio * elapsedMs).toISOString(),
      kind: "activity",
    });
  }
  return entries;
}

export function getChatFeed(
  messages: ChatMessage[],
  members: TeamMember[],
  now: Date,
  yourName: string
): ChatFeedEntry[] {
  const real: ChatFeedEntry[] = messages.map((m) => ({
    id: m.id,
    author: yourName,
    text: m.text,
    sentAt: m.sentAt,
    kind: "message",
  }));
  const synthetic = members.flatMap((member) => getSyntheticActivity(member, now));
  return [...real, ...synthetic].sort(
    (a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime()
  );
}
