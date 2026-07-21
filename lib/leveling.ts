export const LEVEL_TITLES: { minLevel: number; title: string }[] = [
  { minLevel: 25, title: "Quest Master" },
  { minLevel: 20, title: "Legendary Wanderer" },
  { minLevel: 15, title: "Quest Veteran" },
  { minLevel: 10, title: "Seasoned Adventurer" },
  { minLevel: 5, title: "Restless Explorer" },
  { minLevel: 1, title: "Novice Wanderer" },
];

export interface LevelInfo {
  level: number;
  title: string;
  progress: number;
  pointsToNext: number;
}

export function getLevelInfo(totalPoints: number): LevelInfo {
  const level = Math.floor(totalPoints / 100) + 1;
  const title = LEVEL_TITLES.find((t) => level >= t.minLevel)!.title;
  const progress = totalPoints % 100;
  return { level, title, progress, pointsToNext: 100 - progress };
}
