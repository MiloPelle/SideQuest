import { Quest, QuestTier } from "./types";
import { pickN } from "./seededRandom";

const POINTS: Record<Quest["difficulty"], number> = {
  easy: 10,
  medium: 20,
  hard: 35,
};

function quest(
  id: string,
  title: string,
  description: string,
  category: Quest["category"],
  difficulty: Quest["difficulty"]
): Quest {
  return {
    id,
    title,
    description,
    category,
    difficulty,
    points: POINTS[difficulty],
    source: "curated",
    createdBy: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    isActive: true,
  };
}

export const QUESTS: Quest[] = [
  // travel
  quest(
    "travel-1",
    "Explore a new neighborhood",
    "Visit a part of your city or town you've never actually walked through.",
    "travel",
    "easy"
  ),
  quest(
    "travel-2",
    "Try a new cuisine",
    "Eat at a restaurant serving a cuisine you've never tried before.",
    "travel",
    "easy"
  ),
  quest(
    "travel-3",
    "Take a day trip",
    "Go somewhere at least an hour away that you've never been.",
    "travel",
    "medium"
  ),
  quest(
    "travel-4",
    "Get lost on purpose",
    "Pick a direction with no destination in mind and just go, for at least 45 minutes.",
    "travel",
    "hard"
  ),

  // social
  quest(
    "social-1",
    "Call an old friend",
    "Call someone you haven't talked to in over a year, just to catch up.",
    "social",
    "easy"
  ),
  quest(
    "social-2",
    "Write a thank-you note",
    "Write and send a handwritten note to someone who's helped you recently.",
    "social",
    "easy"
  ),
  quest(
    "social-3",
    "Invite someone new",
    "Ask a coworker, neighbor, or acquaintance to grab coffee or a meal.",
    "social",
    "medium"
  ),
  quest(
    "social-4",
    "Host something",
    "Organize a small get-together, even a casual one, and invite at least three people.",
    "social",
    "hard"
  ),

  // creative
  quest(
    "creative-1",
    "Sketch what's in front of you",
    "Spend 10 minutes sketching whatever you can see right now.",
    "creative",
    "easy"
  ),
  quest(
    "creative-2",
    "Write a six-word story",
    "Write a complete story in exactly six words.",
    "creative",
    "easy"
  ),
  quest(
    "creative-3",
    "Make a mood playlist",
    "Build a playlist of at least 10 songs that capture how you feel today.",
    "creative",
    "medium"
  ),
  quest(
    "creative-4",
    "Finish something small",
    "Start and completely finish a small creative project in one sitting (drawing, poem, song, craft).",
    "creative",
    "hard"
  ),

  // adventure
  quest(
    "adventure-1",
    "Take a different route",
    "Get to a familiar destination using a route you've never taken.",
    "adventure",
    "easy"
  ),
  quest(
    "adventure-2",
    "Try a food you've been avoiding",
    "Eat something you've always been hesitant to try.",
    "adventure",
    "easy"
  ),
  quest(
    "adventure-3",
    "Watch the stars",
    "Go somewhere dark enough to actually see the night sky, and stay for at least 15 minutes.",
    "adventure",
    "medium"
  ),
  quest(
    "adventure-4",
    "Do something that scares you a little",
    "Pick one small thing that makes you nervous and do it anyway.",
    "adventure",
    "hard"
  ),

  // wellness
  quest(
    "wellness-1",
    "Walk without your phone",
    "Take a 20-minute walk and leave your phone behind.",
    "wellness",
    "easy"
  ),
  quest(
    "wellness-2",
    "Try meditating",
    "Sit quietly and meditate for 10 minutes, guided or not.",
    "wellness",
    "easy"
  ),
  quest(
    "wellness-3",
    "Cook a meal from scratch",
    "Make a healthy meal from scratch instead of ordering or reheating something.",
    "wellness",
    "medium"
  ),
  quest(
    "wellness-4",
    "Unplug for an evening",
    "Spend an entire evening with no screens: no phone, TV, or computer.",
    "wellness",
    "hard"
  ),

  // learning
  quest(
    "learning-1",
    "Learn five phrases in a new language",
    "Pick a language you don't speak and learn five useful phrases in it.",
    "learning",
    "easy"
  ),
  quest(
    "learning-2",
    "Watch a documentary outside your interests",
    "Watch a full documentary on a topic you know almost nothing about.",
    "learning",
    "easy"
  ),
  quest(
    "learning-3",
    "Learn a magic trick",
    "Learn and practice one magic trick until you can actually perform it.",
    "learning",
    "medium"
  ),
  quest(
    "learning-4",
    "Teach yourself a new skill",
    "Spend at least an hour learning the basics of a skill you've never tried.",
    "learning",
    "hard"
  ),
];

export function getRandomQuest(excludeId?: string): Quest {
  const pool = QUESTS.filter(
    (q) => q.isActive && (excludeId === undefined || q.id !== excludeId)
  );
  const candidates = pool.length > 0 ? pool : QUESTS.filter((q) => q.isActive);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

const DAILY_EXCLUSIVE_COUNT = 3;
export const DAILY_BONUS_MULTIPLIER = 1.5;
export const WEEKLY_BONUS_MULTIPLIER = 3;

export function getDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getWeekKey(date: Date): string {
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  return String(Math.floor(date.getTime() / weekMs));
}

export function getDailyExclusiveQuests(date: Date): Quest[] {
  const activeQuests = QUESTS.filter((q) => q.isActive);
  return pickN(activeQuests, DAILY_EXCLUSIVE_COUNT, `daily:${getDateKey(date)}`);
}

export function getWeeklyExclusiveQuest(date: Date): Quest {
  const activeQuests = QUESTS.filter((q) => q.isActive);
  const dailyIds = new Set(getDailyExclusiveQuests(date).map((q) => q.id));
  const candidates = activeQuests.filter((q) => !dailyIds.has(q.id));
  return pickN(candidates, 1, `weekly:${getWeekKey(date)}`)[0];
}

export function getRegularPool(date: Date): Quest[] {
  const exclusiveIds = new Set([
    ...getDailyExclusiveQuests(date).map((q) => q.id),
    getWeeklyExclusiveQuest(date).id,
  ]);
  return QUESTS.filter((q) => q.isActive && !exclusiveIds.has(q.id));
}

export function pickRandomQuest(pool: Quest[], excludeId?: string): Quest {
  const candidates = pool.filter((q) => excludeId === undefined || q.id !== excludeId);
  const finalPool = candidates.length > 0 ? candidates : pool;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

export function awardedPointsFor(quest: Quest, tier: QuestTier): number {
  if (tier === "daily") return Math.round(quest.points * DAILY_BONUS_MULTIPLIER);
  if (tier === "weekly") return Math.round(quest.points * WEEKLY_BONUS_MULTIPLIER);
  return quest.points;
}
