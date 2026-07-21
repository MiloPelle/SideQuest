import { Completion, QuestCategory } from "./types";
import { QUESTS } from "./quests";

const CATEGORY_BY_QUEST_ID = new Map<string, QuestCategory>(QUESTS.map((q) => [q.id, q.category]));

function emptyCategoryRecord(): Record<QuestCategory, number> {
  return { travel: 0, social: 0, creative: 0, adventure: 0, wellness: 0, learning: 0 };
}

export function getCategoryPoints(completions: Completion[]): Record<QuestCategory, number> {
  const totals = emptyCategoryRecord();
  for (const c of completions) {
    const category = CATEGORY_BY_QUEST_ID.get(c.questId);
    if (category) totals[category] += c.pointsAwarded;
  }
  return totals;
}

export function getCategoryCompletionCounts(completions: Completion[]): Record<QuestCategory, number> {
  const counts = emptyCategoryRecord();
  for (const c of completions) {
    const category = CATEGORY_BY_QUEST_ID.get(c.questId);
    if (category) counts[category] += 1;
  }
  return counts;
}
