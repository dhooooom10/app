import type { GameMeta } from './catalog';
import type { GameOutcome } from './types';

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

export function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export interface Evaluation {
  accuracy: number;
  /** 0..1, or null when speed is not part of this game. */
  speedScore: number | null;
  performance: number;
  meanRtMs: number | null;
  score: number;
}

/** Accuracy from an outcome, robust to empty games. */
export function outcomeAccuracy(o: GameOutcome): number {
  if (typeof o.accuracy === 'number' && Number.isFinite(o.accuracy)) return clamp(o.accuracy);
  if (o.total <= 0) return 0;
  return clamp(o.correct / o.total);
}

/**
 * Turn raw game facts into a performance value.
 * - Accuracy is always the main factor.
 * - Speed only contributes `speedWeight` (≤ 0.4) and only multiplies accuracy,
 *   so answering fast but wrong can never score well.
 * - Time ranges scale with the age group (`timeScale`).
 */
export function evaluate(meta: GameMeta, outcome: GameOutcome, level: number, timeScale = 1): Evaluation {
  const accuracy = outcomeAccuracy(outcome);
  const rts = (outcome.reactionTimesMs ?? []).filter((t) => Number.isFinite(t) && t > 0);
  const meanRtMs = rts.length ? Math.round(mean(rts)) : null;

  let speedScore: number | null = null;
  if (meta.speedWeight > 0 && meta.rtRangeMs && meanRtMs !== null) {
    const [fast, slow] = meta.rtRangeMs.map((v) => v * timeScale);
    speedScore = clamp((slow - meanRtMs) / (slow - fast));
  }
  const w = speedScore === null ? 0 : meta.speedWeight;
  const performance = clamp(accuracy * (1 - w + w * (speedScore ?? 0)));
  return { accuracy, speedScore, performance, meanRtMs, score: pointsFor(performance, level) };
}

/** Points shown to the player: harder levels are worth more. */
export function pointsFor(performance: number, level: number): number {
  return Math.round(clamp(performance) * 100 * (1 + (level - 1) * 0.2));
}

/**
 * Skill index of one result on a 0..1000 scale:
 * fully mastering level L ≈ L × 100. Used for skill scores and charts.
 */
export function resultIndex(level: number, performance: number): number {
  return Math.round(clamp((level - 1 + clamp(performance)) / 10) * 1000);
}

/**
 * Base XP for a result. To avoid rewarding compulsive play, XP is halved once
 * the player has trained more than twice their daily goal that day.
 */
export function xpFor(performance: number, minutesTodayBefore: number, dailyGoalMinutes: number): number {
  const base = 10 + Math.round(clamp(performance) * 20);
  return minutesTodayBefore >= dailyGoalMinutes * 2 ? Math.round(base / 2) : base;
}
