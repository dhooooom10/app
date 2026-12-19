import { completedPlanDays } from './plan';
import { addDays, startOfWeek } from './dates';
import { createRng, hashSeed } from './rng';
import { SKILLS, type FocusSessionRecord, type ResultRecord, type Skill } from './types';

/**
 * Daily and weekly challenges. They are generated from the date (same for the
 * whole day/week) and their completion is computed from real results, so they
 * need no extra storage and sync automatically with results.
 */
export type DailyKind = 'complete-plan' | 'accuracy-skill' | 'deep-focus' | 'try-new' | 'three-skills';
export type WeeklyKind = 'train-days' | 'variety' | 'deep-sessions' | 'focus-minutes' | 'plans';

export interface Challenge<K extends string = string> {
  id: string;
  kind: K;
  skill?: Skill;
  target: number;
}

export interface ChallengeStatus<K extends string = string> extends Challenge<K> {
  current: number;
  done: boolean;
}

const DAILY_KINDS: DailyKind[] = ['complete-plan', 'accuracy-skill', 'deep-focus', 'try-new', 'three-skills'];
const WEEKLY_KINDS: WeeklyKind[] = ['train-days', 'variety', 'deep-sessions', 'focus-minutes', 'plans'];

export const WEEKLY_TARGETS: Record<WeeklyKind, number> = {
  'train-days': 4,
  variety: 6,
  'deep-sessions': 3,
  'focus-minutes': 30,
  plans: 3,
};

export function dailyChallenge(day: string): Challenge<DailyKind> {
  const rng = createRng(hashSeed(`daily:${day}`));
  const kind = rng.pick(DAILY_KINDS);
  const skill = kind === 'accuracy-skill' ? rng.pick(SKILLS.filter((s) => s !== 'deep')) : undefined;
  const target = kind === 'three-skills' ? 3 : 1;
  return { id: `daily:${day}:${kind}`, kind, skill, target };
}

export function weeklyChallenges(day: string): Challenge<WeeklyKind>[] {
  const week = startOfWeek(day);
  const rng = createRng(hashSeed(`weekly:${week}`));
  return rng.sample(WEEKLY_KINDS, 2).map((kind) => ({
    id: `weekly:${week}:${kind}`,
    kind,
    target: WEEKLY_TARGETS[kind],
  }));
}

/** Results grouped by day, built once so evaluating many days stays linear. */
export interface ResultIndex {
  byDay: Map<string, ResultRecord[]>;
  planDays: Set<string>;
}

export function indexResults(results: readonly ResultRecord[]): ResultIndex {
  const byDay = new Map<string, ResultRecord[]>();
  for (const r of results) {
    if (r.context === 'assessment') continue;
    const list = byDay.get(r.localDate);
    if (list) list.push(r);
    else byDay.set(r.localDate, [r]);
  }
  return { byDay, planDays: completedPlanDays(results) };
}

export function evaluateDaily(
  day: string,
  results: readonly ResultRecord[],
  index: ResultIndex = indexResults(results),
): ChallengeStatus<DailyKind> {
  const c = dailyChallenge(day);
  const todays = index.byDay.get(day) ?? [];
  let current = 0;
  switch (c.kind) {
    case 'complete-plan':
      current = index.planDays.has(day) ? 1 : 0;
      break;
    case 'accuracy-skill':
      current = todays.some((r) => r.skill === c.skill && r.accuracy >= 0.8) ? 1 : 0;
      break;
    case 'deep-focus':
      current = todays.some((r) => r.skill === 'deep' && r.accuracy >= 0.7) ? 1 : 0;
      break;
    case 'try-new': {
      const recent = new Set<string>();
      for (let i = 1; i <= 7; i++) for (const r of index.byDay.get(addDays(day, -i)) ?? []) recent.add(r.gameId);
      current = todays.some((r) => !recent.has(r.gameId)) ? 1 : 0;
      break;
    }
    case 'three-skills':
      current = Math.min(3, new Set(todays.map((r) => r.skill)).size);
      break;
  }
  return { ...c, current, done: current >= c.target };
}

export function evaluateWeekly(
  day: string,
  results: readonly ResultRecord[],
  focusSessions: readonly FocusSessionRecord[],
  index: ResultIndex = indexResults(results),
): ChallengeStatus<WeeklyKind>[] {
  const week = startOfWeek(day);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const last = weekDays[6];
  // YYYY-MM-DD strings compare in date order.
  const inWeek = (d: string) => d >= week && d <= last;
  const rs = weekDays.flatMap((d) => index.byDay.get(d) ?? []);
  return weeklyChallenges(day).map((c) => {
    let current = 0;
    switch (c.kind) {
      case 'train-days':
        current = new Set(rs.map((r) => r.localDate)).size;
        break;
      case 'variety':
        current = new Set(rs.map((r) => r.gameId)).size;
        break;
      case 'deep-sessions':
        current = rs.filter((r) => r.skill === 'deep').length;
        break;
      case 'focus-minutes':
        current = Math.floor(
          focusSessions.filter((s) => inWeek(s.localDate)).reduce((a, s) => a + s.actualMs, 0) / 60000,
        );
        break;
      case 'plans':
        current = weekDays.filter((d) => index.planDays.has(d)).length;
        break;
    }
    return { ...c, current: Math.min(current, c.target), done: current >= c.target };
  });
}
