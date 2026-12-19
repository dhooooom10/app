import { indexOf } from './analytics';
import { mean } from './scoring';
import { diffDays } from './dates';
import { computeStreak, STREAK_GRACE_DAYS } from './streak';
import { SKILLS, type FocusSessionRecord, type ResultRecord, type Skill } from './types';

export const ACHIEVEMENT_IDS = [
  'first-session',
  'games-10',
  'games-50',
  'games-100',
  'streak-3',
  'streak-7',
  'streak-30',
  'accuracy-90',
  'deep-focus',
  'daily-plan',
  'all-skills',
  'explorer',
  'level-5',
  'improved-baseline',
  'focus-hour',
] as const;
export type AchievementId = (typeof ACHIEVEMENT_IDS)[number];

export interface AchievementState {
  id: AchievementId;
  unlockedAt: number | null;
  /** Progress toward the goal (for locked badges). */
  current: number;
  target: number;
}

interface Running {
  games: number;
  gameIds: Set<string>;
  skills: Set<Skill>;
  days: Set<string>;
  bestStreak: number;
  accuracy90: boolean;
  deep: boolean;
  plans: number;
  maxLevel: number;
  perSkill: Record<Skill, number[]>;
  baseline: Partial<Record<Skill, number>>;
  baselineDay: string | null;
  improved: boolean;
  focusMs: number;
}

const TARGETS: Record<AchievementId, (s: Running) => [number, number]> = {
  'first-session': (s) => [s.games, 1],
  'games-10': (s) => [s.games, 10],
  'games-50': (s) => [s.games, 50],
  'games-100': (s) => [s.games, 100],
  'streak-3': (s) => [s.bestStreak, 3],
  'streak-7': (s) => [s.bestStreak, 7],
  'streak-30': (s) => [s.bestStreak, 30],
  'accuracy-90': (s) => [s.accuracy90 ? 1 : 0, 1],
  'deep-focus': (s) => [s.deep ? 1 : 0, 1],
  'daily-plan': (s) => [s.plans, 1],
  'all-skills': (s) => [s.skills.size, SKILLS.length],
  explorer: (s) => [s.gameIds.size, 10],
  'level-5': (s) => [s.maxLevel, 5],
  'improved-baseline': (s) => [s.improved ? 1 : 0, 1],
  'focus-hour': (s) => [Math.floor(s.focusMs / 60000), 60],
};

/** Improvement badge: a skill score ≥ 100 points (10% of the scale) above its baseline. */
export const IMPROVEMENT_POINTS = 100;

/**
 * Replays the timeline of results and focus sessions to find when each badge
 * was earned. Pure and deterministic: the same data always gives the same badges.
 */
export function computeAchievements(
  results: readonly ResultRecord[],
  focusSessions: readonly FocusSessionRecord[],
): AchievementState[] {
  type Event = { at: number; r?: ResultRecord; f?: FocusSessionRecord };
  const events: Event[] = [
    ...results.map((r) => ({ at: r.playedAt, r })),
    ...focusSessions.map((f) => ({ at: f.startedAt + f.actualMs, f })),
  ].sort((a, b) => a.at - b.at);

  const s: Running = {
    games: 0,
    gameIds: new Set(),
    skills: new Set(),
    days: new Set(),
    bestStreak: 0,
    accuracy90: false,
    deep: false,
    plans: 0,
    maxLevel: 0,
    perSkill: { focus: [], memory: [], logic: [], speed: [], deep: [] },
    baseline: {},
    baselineDay: null,
    improved: false,
    focusMs: 0,
  };
  const unlocked = new Map<AchievementId, number>();
  const planSlots = new Map<string, Set<number>>();
  let lastDay: string | null = null;
  let run = 0;

  for (const e of events) {
    if (e.r) {
      const r = e.r;
      s.games++;
      s.gameIds.add(r.gameId);
      s.skills.add(r.skill);
      if (!s.days.has(r.localDate)) {
        // Incremental streak while days arrive in order; full recount otherwise (e.g. timezone travel).
        s.days.add(r.localDate);
        if (lastDay === null || r.localDate > lastDay) {
          run = lastDay !== null && diffDays(lastDay, r.localDate) <= STREAK_GRACE_DAYS + 1 ? run + 1 : 1;
          lastDay = r.localDate;
          s.bestStreak = Math.max(s.bestStreak, run);
        } else {
          const info = computeStreak(s.days, lastDay);
          run = info.current;
          s.bestStreak = Math.max(s.bestStreak, info.longest);
        }
      }
      if (r.accuracy >= 0.9 && r.total >= 5) s.accuracy90 = true;
      if (r.skill === 'deep' && r.context !== 'assessment' && r.accuracy >= 0.7) s.deep = true;
      if (r.planDate && r.planSlot !== null && r.planSize) {
        const slots = planSlots.get(r.planDate) ?? new Set<number>();
        slots.add(r.planSlot);
        planSlots.set(r.planDate, slots);
        if (slots.size === r.planSize) s.plans++;
      }
      if (r.context !== 'assessment') s.maxLevel = Math.max(s.maxLevel, r.level);
      const idx = indexOf(r);
      s.perSkill[r.skill].push(idx);
      if (r.context === 'assessment' && (s.baselineDay === null || s.baselineDay === r.localDate)) {
        s.baselineDay = r.localDate;
        s.baseline[r.skill] = idx;
      } else if (r.context !== 'assessment') {
        const base = s.baseline[r.skill];
        const recent = s.perSkill[r.skill].slice(-5);
        if (base !== undefined && recent.length >= 3 && mean(recent) >= base + IMPROVEMENT_POINTS) {
          s.improved = true;
        }
      }
    } else if (e.f) {
      s.focusMs += e.f.actualMs;
    }
    for (const id of ACHIEVEMENT_IDS) {
      if (unlocked.has(id)) continue;
      const [cur, target] = TARGETS[id](s);
      if (cur >= target) unlocked.set(id, e.at);
    }
  }

  return ACHIEVEMENT_IDS.map((id) => {
    const [cur, target] = TARGETS[id](s);
    return { id, unlockedAt: unlocked.get(id) ?? null, current: Math.min(cur, target), target };
  });
}
