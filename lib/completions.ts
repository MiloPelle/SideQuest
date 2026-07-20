import { Completion, QuestTier } from "./types";

export function isCompletedInPeriod(
  completions: Completion[],
  questId: string,
  tier: QuestTier,
  periodKey: string
): boolean {
  return completions.some(
    (c) => c.questId === questId && c.tier === tier && c.periodKey === periodKey
  );
}
