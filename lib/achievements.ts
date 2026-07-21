import { Achievement, Completion, QuestCategory } from "./types";
import { getCategoryCompletionCounts } from "./categoryStats";

const DAY_MS = 24 * 60 * 60 * 1000;

const CATEGORIES: QuestCategory[] = ["travel", "social", "creative", "adventure", "wellness", "learning"];
const CATEGORY_LABEL: Record<QuestCategory, string> = {
  travel: "Travel",
  social: "Social",
  creative: "Creative",
  adventure: "Adventure",
  wellness: "Wellness",
  learning: "Learning",
};

const POINTS_THRESHOLDS: readonly number[] = [100, 500, 1500];
const COMPLETIONS_THRESHOLDS: readonly number[] = [10, 50, 150];
const CATEGORY_THRESHOLDS: readonly number[] = [3, 8, 15];
const STREAK_THRESHOLDS: readonly number[] = [3, 7, 30];

export const ACHIEVEMENTS: Achievement[] = [
  { id: "points-1", track: "points", tier: 1, label: "First Steps", description: "Earn 100 total points." },
  { id: "points-2", track: "points", tier: 2, label: "Building Momentum", description: "Earn 500 total points." },
  { id: "points-3", track: "points", tier: 3, label: "Point Hoarder", description: "Earn 1500 total points.", grantsItemId: "item-hat-points" },

  { id: "completions-1", track: "completions", tier: 1, label: "Getting Started", description: "Complete 10 quests." },
  { id: "completions-2", track: "completions", tier: 2, label: "Quest Regular", description: "Complete 50 quests." },
  { id: "completions-3", track: "completions", tier: 3, label: "Quest Machine", description: "Complete 150 quests.", grantsItemId: "item-accessory-completions" },

  { id: "streak-1", track: "streak", tier: 1, label: "On a Roll", description: "Complete a quest 3 days in a row." },
  { id: "streak-2", track: "streak", tier: 2, label: "Consistent", description: "Complete a quest 7 days in a row." },
  { id: "streak-3", track: "streak", tier: 3, label: "Unstoppable", description: "Complete a quest 30 days in a row.", grantsItemId: "item-hat-streak" },

  { id: "first-daily", track: "first", label: "Daily Debut", description: "Complete your first daily exclusive quest.", grantsItemId: "item-outfit-first-daily" },
  { id: "first-weekly", track: "first", label: "Weekly Winner", description: "Complete your first weekly exclusive quest.", grantsItemId: "item-hat-first-weekly" },
  { id: "first-team", track: "first", label: "Team Player", description: "Complete your first team quest.", grantsItemId: "item-accessory-first-team" },

  ...CATEGORIES.flatMap((category): Achievement[] => [
    {
      id: `category-${category}-1`,
      track: "category",
      tier: 1,
      label: `${CATEGORY_LABEL[category]} Novice`,
      description: `Complete 3 ${category} quests.`,
    },
    {
      id: `category-${category}-2`,
      track: "category",
      tier: 2,
      label: `${CATEGORY_LABEL[category]} Adept`,
      description: `Complete 8 ${category} quests.`,
    },
    {
      id: `category-${category}-3`,
      track: "category",
      tier: 3,
      label: `${CATEGORY_LABEL[category]} Master`,
      description: `Complete 15 ${category} quests.`,
      grantsItemId: `item-outfit-${category}`,
    },
  ]),
];

export function getLongestStreak(completions: Completion[]): number {
  const dayKeys = new Set(
    completions.map((c) => {
      const d = new Date(c.completedAt);
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    })
  );
  const dayNumbers = Array.from(dayKeys)
    .map((key) => {
      const [y, m, d] = key.split("-").map(Number);
      return Math.round(new Date(y, m, d).getTime() / DAY_MS);
    })
    .sort((a, b) => a - b);

  if (dayNumbers.length === 0) return 0;

  let longest = 1;
  let current = 1;
  for (let i = 1; i < dayNumbers.length; i++) {
    current = dayNumbers[i] === dayNumbers[i - 1] + 1 ? current + 1 : 1;
    longest = Math.max(longest, current);
  }
  return longest;
}

function hasTier(value: number, thresholds: readonly number[], tier: number): boolean {
  return value >= thresholds[tier - 1];
}

export function computeEarnedAchievements(completions: Completion[], totalPoints: number): Achievement[] {
  const categoryCounts = getCategoryCompletionCounts(completions);
  const longestStreak = getLongestStreak(completions);

  return ACHIEVEMENTS.filter((a) => {
    if (a.track === "points") return hasTier(totalPoints, POINTS_THRESHOLDS, a.tier!);
    if (a.track === "completions") return hasTier(completions.length, COMPLETIONS_THRESHOLDS, a.tier!);
    if (a.track === "streak") return hasTier(longestStreak, STREAK_THRESHOLDS, a.tier!);
    if (a.track === "category") {
      const category = a.id.split("-")[1] as QuestCategory;
      return hasTier(categoryCounts[category], CATEGORY_THRESHOLDS, a.tier!);
    }
    if (a.track === "first") {
      if (a.id === "first-daily") return completions.some((c) => c.tier === "daily");
      if (a.id === "first-weekly") return completions.some((c) => c.tier === "weekly");
      if (a.id === "first-team") return completions.some((c) => c.tier === "team");
    }
    return false;
  });
}
