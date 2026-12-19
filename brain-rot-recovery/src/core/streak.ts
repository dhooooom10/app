import { diffDays } from './dates';

/**
 * Gentle training streak: it counts days trained, and a single missed day
 * does not break it (rest days are healthy). Two missed days in a row do.
 */
export const STREAK_GRACE_DAYS = 1;

export interface StreakInfo {
  current: number;
  longest: number;
  /** True when the player has not trained today but the streak is still alive. */
  atRisk: boolean;
}

export function computeStreak(trainedDays: Iterable<string>, today: string): StreakInfo {
  const days = [...new Set(trainedDays)].filter((d) => diffDays(d, today) >= 0).sort();
  if (days.length === 0) return { current: 0, longest: 0, atRisk: false };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    run = diffDays(days[i - 1], days[i]) <= STREAK_GRACE_DAYS + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  const last = days[days.length - 1];
  const gap = diffDays(last, today);
  const current = gap <= STREAK_GRACE_DAYS + 1 ? run : 0;
  return { current, longest, atRisk: current > 0 && gap > 0 };
}
