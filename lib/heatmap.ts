import { Completion } from "./types";
import { getDateKey } from "./quests";

const HEATMAP_DAYS = 84; // 12 weeks x 7 days
const DAY_MS = 24 * 60 * 60 * 1000;

export interface HeatmapDay {
  date: string;
  count: number;
}

export function getHeatmapWeeks(completions: Completion[], now: Date): HeatmapDay[][] {
  const countByDate = new Map<string, number>();
  for (const c of completions) {
    const key = getDateKey(new Date(c.completedAt));
    countByDate.set(key, (countByDate.get(key) ?? 0) + 1);
  }

  const days: HeatmapDay[] = [];
  for (let i = HEATMAP_DAYS - 1; i >= 0; i--) {
    const date = new Date(now.getTime() - i * DAY_MS);
    const key = getDateKey(date);
    days.push({ date: key, count: countByDate.get(key) ?? 0 });
  }

  const weeks: HeatmapDay[][] = [];
  for (let w = 0; w < HEATMAP_DAYS / 7; w++) {
    weeks.push(days.slice(w * 7, w * 7 + 7));
  }
  return weeks;
}
