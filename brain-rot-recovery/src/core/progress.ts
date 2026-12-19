import { computeAchievements, type AchievementState } from './achievements';
import { replayAdaptive, type AdaptState } from './adaptive';
import { overallScore, skillScores, type SkillScore } from './analytics';
import { evaluateDaily, evaluateWeekly, indexResults } from './challenges';
import { startOfWeek } from './dates';
import { BONUS_XP, levelFromXp, type LevelInfo } from './levels';
import { completedPlanDays } from './plan';
import { computeStreak, type StreakInfo } from './streak';
import type { FocusSessionRecord, GameId, ResultRecord, Skill } from './types';

/**
 * Everything the UI shows about progress, derived from stored events only.
 * Nothing here is cached in the database, so it can never drift from the data.
 */
export interface Derived {
  adaptive: Partial<Record<GameId, AdaptState>>;
  scores: Record<Skill, SkillScore>;
  overall: number | null;
  xp: { base: number; bonus: number; total: number };
  level: LevelInfo;
  streak: StreakInfo;
  personalBests: Partial<Record<GameId, number>>;
  playsByGame: Partial<Record<GameId, number>>;
  achievements: AchievementState[];
  planDays: Set<string>;
  totalGames: number;
  totalMinutes: number;
  focusMinutes: number;
}

export function derive(input: {
  results: readonly ResultRecord[];
  focusSessions: readonly FocusSessionRecord[];
  baselineLevels: Partial<Record<Skill, number>>;
  ageStartLevel: number;
  today: string;
}): Derived {
  const { results, focusSessions, today } = input;
  const adaptive = replayAdaptive(results, input.baselineLevels, input.ageStartLevel);
  const scores = skillScores(results);
  const planDays = completedPlanDays(results);

  const personalBests: Partial<Record<GameId, number>> = {};
  const playsByGame: Partial<Record<GameId, number>> = {};
  const days = new Set<string>();
  let base = 0;
  let ms = 0;
  for (const r of results) {
    base += r.xp;
    ms += r.durationMs;
    days.add(r.localDate);
    playsByGame[r.gameId] = (playsByGame[r.gameId] ?? 0) + 1;
    if (r.context !== 'assessment') {
      personalBests[r.gameId] = Math.max(personalBests[r.gameId] ?? 0, r.score);
    }
  }

  let bonus = planDays.size * BONUS_XP.dailyPlan;
  const index = indexResults(results);
  for (const day of days) if (evaluateDaily(day, results, index).done) bonus += BONUS_XP.dailyChallenge;
  const weeks = new Set([...days, ...focusSessions.map((f) => f.localDate)].map(startOfWeek));
  for (const week of weeks) {
    for (const c of evaluateWeekly(week, results, focusSessions, index)) if (c.done) bonus += BONUS_XP.weeklyChallenge;
  }
  const total = base + bonus;

  return {
    adaptive,
    scores,
    overall: overallScore(scores),
    xp: { base, bonus, total },
    level: levelFromXp(total),
    streak: computeStreak(days, today),
    personalBests,
    playsByGame,
    achievements: computeAchievements(results, focusSessions),
    planDays,
    totalGames: results.length,
    totalMinutes: ms / 60000,
    focusMinutes: focusSessions.reduce((a, f) => a + f.actualMs, 0) / 60000,
  };
}
