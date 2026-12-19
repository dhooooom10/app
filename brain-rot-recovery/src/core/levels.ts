/** Player level from total XP. Reaching level n needs 50·n·(n−1) XP (100, 300, 600, 1000, …). */
export function xpForLevel(level: number): number {
  return 50 * level * (level - 1);
}

export interface LevelInfo {
  level: number;
  xp: number;
  /** XP earned inside the current level. */
  intoLevel: number;
  /** XP needed to go from the current level to the next. */
  levelSpan: number;
  progress: number;
}

export function levelFromXp(xp: number): LevelInfo {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  const base = xpForLevel(level);
  const span = xpForLevel(level + 1) - base;
  return { level, xp, intoLevel: xp - base, levelSpan: span, progress: (xp - base) / span };
}

export const BONUS_XP = {
  dailyPlan: 30,
  dailyChallenge: 20,
  weeklyChallenge: 50,
} as const;
