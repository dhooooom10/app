import { addDays, addMonths, diffDays, startOfMonth, startOfWeek } from './dates';
import { mean, resultIndex } from './scoring';
import { SKILLS, type GameId, type ResultRecord, type Skill } from './types';

/**
 * Analytics derived only from stored results. When there is no data the
 * functions return `null` instead of a number, so the UI can say so honestly.
 */

export const SCORE_WINDOW = 5;

export interface SkillScore {
  skill: Skill;
  /** 0..1000, mean index of the last SCORE_WINDOW results; null without data. */
  score: number | null;
  samples: number;
  /** From the first assessment, if any. */
  baseline: number | null;
  lastPlayed: string | null;
}

export const indexOf = (r: ResultRecord) => resultIndex(r.level, r.performance);

export function skillScores(results: readonly ResultRecord[]): Record<Skill, SkillScore> {
  const out = {} as Record<Skill, SkillScore>;
  const firstAssessmentDay = results.find((r) => r.context === 'assessment')?.localDate ?? null;
  for (const skill of SKILLS) {
    const mine = results.filter((r) => r.skill === skill);
    const last = mine.slice(-SCORE_WINDOW);
    const base = mine.filter((r) => r.context === 'assessment' && r.localDate === firstAssessmentDay);
    out[skill] = {
      skill,
      score: last.length ? Math.round(mean(last.map(indexOf))) : null,
      samples: mine.length,
      baseline: base.length ? Math.round(mean(base.map(indexOf))) : null,
      lastPlayed: mine.length ? mine[mine.length - 1].localDate : null,
    };
  }
  return out;
}

/** Cognitive Training Score: mean of the skill scores that have data. */
export function overallScore(scores: Record<Skill, SkillScore>): number | null {
  const values = SKILLS.map((s) => scores[s].score).filter((v): v is number => v !== null);
  return values.length ? Math.round(mean(values)) : null;
}

export type Period = 'day' | 'week' | 'month';

export interface Bucket {
  /** First day of the bucket (YYYY-MM-DD). */
  start: string;
  sessions: number;
  minutes: number;
  avgIndex: number | null;
  avgAccuracy: number | null;
  bySkill: Record<Skill, number | null>;
}

export function bucketStart(day: string, period: Period): string {
  if (period === 'day') return day;
  if (period === 'week') return startOfWeek(day);
  return startOfMonth(day);
}

function shift(start: string, period: Period, n: number): string {
  if (period === 'day') return addDays(start, n);
  if (period === 'week') return addDays(start, 7 * n);
  return addMonths(start, n);
}

function summarize(start: string, rs: readonly ResultRecord[]): Bucket {
  const bySkill = {} as Record<Skill, number | null>;
  for (const skill of SKILLS) {
    const xs = rs.filter((r) => r.skill === skill);
    bySkill[skill] = xs.length ? Math.round(mean(xs.map(indexOf))) : null;
  }
  return {
    start,
    sessions: rs.length,
    minutes: Math.round(rs.reduce((a, r) => a + r.durationMs, 0) / 6000) / 10,
    avgIndex: rs.length ? Math.round(mean(rs.map(indexOf))) : null,
    avgAccuracy: rs.length ? mean(rs.map((r) => r.accuracy)) : null,
    bySkill,
  };
}

/** The last `count` buckets (oldest first), including the current one. */
export function series(results: readonly ResultRecord[], period: Period, count: number, today: string): Bucket[] {
  const current = bucketStart(today, period);
  const groups = new Map<string, ResultRecord[]>();
  for (const r of results) {
    const k = bucketStart(r.localDate, period);
    const list = groups.get(k);
    if (list) list.push(r);
    else groups.set(k, [r]);
  }
  const out: Bucket[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const start = shift(current, period, -i);
    out.push(summarize(start, groups.get(start) ?? []));
  }
  return out;
}

export interface Comparison {
  current: Bucket;
  previous: Bucket;
  /** Change in average index (null if either side has no data). */
  delta: number | null;
  bySkill: Record<Skill, number | null>;
}

export function comparePeriods(results: readonly ResultRecord[], period: Period, today: string): Comparison {
  const [previous, current] = series(results, period, 2, today);
  const bySkill = {} as Record<Skill, number | null>;
  for (const s of SKILLS) {
    const a = previous.bySkill[s];
    const b = current.bySkill[s];
    bySkill[s] = a !== null && b !== null ? b - a : null;
  }
  const delta =
    previous.avgIndex !== null && current.avgIndex !== null ? current.avgIndex - previous.avgIndex : null;
  return { current, previous, delta, bySkill };
}

export interface Improvement {
  gameId: GameId;
  from: number;
  to: number;
  delta: number;
  plays: number;
}

/** Games with the biggest gain between their first and last plays (needs ≥ 4 plays). */
export function mostImproved(results: readonly ResultRecord[], limit = 3): Improvement[] {
  const byGame = new Map<GameId, ResultRecord[]>();
  for (const r of results) {
    if (r.context === 'assessment') continue;
    const list = byGame.get(r.gameId);
    if (list) list.push(r);
    else byGame.set(r.gameId, [r]);
  }
  const out: Improvement[] = [];
  for (const [gameId, rs] of byGame) {
    if (rs.length < 4) continue;
    const n = Math.min(3, Math.floor(rs.length / 2));
    const from = Math.round(mean(rs.slice(0, n).map(indexOf)));
    const to = Math.round(mean(rs.slice(-n).map(indexOf)));
    if (to > from) out.push({ gameId, from, to, delta: to - from, plays: rs.length });
  }
  return out.sort((a, b) => b.delta - a.delta).slice(0, limit);
}

export type WeakReason = 'untrained' | 'stale' | 'lowest';

export interface WeakPoint {
  skill: Skill;
  reason: WeakReason;
}

/** Skills worth practising next: never trained, not trained for a week, or currently lowest. */
export function weakPoints(scores: Record<Skill, SkillScore>, today: string): WeakPoint[] {
  const out: WeakPoint[] = [];
  for (const s of SKILLS) {
    const sc = scores[s];
    if (sc.samples === 0) out.push({ skill: s, reason: 'untrained' });
    else if (sc.lastPlayed && diffDays(sc.lastPlayed, today) >= 7) out.push({ skill: s, reason: 'stale' });
  }
  const scored = SKILLS.filter((s) => scores[s].score !== null).sort(
    (a, b) => (scores[a].score ?? 0) - (scores[b].score ?? 0),
  );
  if (scored.length >= 2 && !out.some((w) => w.skill === scored[0])) {
    out.push({ skill: scored[0], reason: 'lowest' });
  }
  return out;
}

export function minutesOn(results: readonly ResultRecord[], day: string): number {
  return results.filter((r) => r.localDate === day).reduce((a, r) => a + r.durationMs, 0) / 60000;
}
