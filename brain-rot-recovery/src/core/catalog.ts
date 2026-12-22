import type { AgeGroup, GameId, Skill } from './types';

/**
 * Pure game metadata used by the domain logic (scoring, plans, entitlements).
 * UI components live in `src/games` and are attached in `src/games/registry.ts`.
 */
export interface GameMeta {
  id: GameId;
  skill: Skill;
  /** Free games are always available; premium ones only when Premium is enabled and active. */
  tier: 'free' | 'premium';
  /**
   * Share of performance that comes from speed (0..0.4). Accuracy always
   * dominates: performance = accuracy × (1 − w + w × speedScore).
   */
  speedWeight: number;
  /** Mean response time (ms, adult) that earns full speed credit, and the time that earns none. */
  rtRangeMs?: [fast: number, slow: number];
  /** Rough length of one play-through for an adult, in seconds. */
  estSeconds: number;
}

const m = (
  id: GameId,
  skill: Skill,
  tier: GameMeta['tier'],
  speedWeight: number,
  estSeconds: number,
  rtRangeMs?: [number, number],
): GameMeta => ({ id, skill, tier, speedWeight, estSeconds, rtRangeMs });

export const CATALOG: Record<GameId, GameMeta> = {
  // Focus & attention
  'color-focus': m('color-focus', 'focus', 'free', 0.2, 90, [700, 2200]),
  'odd-one': m('odd-one', 'focus', 'free', 0.2, 90, [1200, 5000]),
  'selective-attention': m('selective-attention', 'focus', 'free', 0.15, 120, [6000, 20000]),
  'spot-difference': m('spot-difference', 'focus', 'premium', 0.15, 150, [4000, 15000]),
  'moving-target': m('moving-target', 'focus', 'premium', 0, 120),
  distraction: m('distraction', 'focus', 'premium', 0.2, 90, [500, 1600]),
  // Memory
  'memory-cards': m('memory-cards', 'memory', 'free', 0, 120),
  'number-memory': m('number-memory', 'memory', 'free', 0, 120),
  'spatial-memory': m('spatial-memory', 'memory', 'free', 0, 120),
  'sequence-memory': m('sequence-memory', 'memory', 'premium', 0, 120),
  'visual-memory': m('visual-memory', 'memory', 'premium', 0, 120),
  'word-recall': m('word-recall', 'memory', 'premium', 0, 150),
  // Logic
  'number-sequence': m('number-sequence', 'logic', 'free', 0.1, 150, [5000, 30000]),
  'mental-math': m('mental-math', 'logic', 'free', 0.15, 120, [3000, 15000]),
  'pattern-recognition': m('pattern-recognition', 'logic', 'free', 0.1, 150, [5000, 30000]),
  'logic-puzzles': m('logic-puzzles', 'logic', 'premium', 0, 180),
  'missing-piece': m('missing-piece', 'logic', 'premium', 0.1, 150, [5000, 30000]),
  'critical-thinking': m('critical-thinking', 'logic', 'premium', 0, 180),
  // Processing speed
  reaction: m('reaction', 'speed', 'free', 0.4, 75, [260, 650]),
  'number-compare': m('number-compare', 'speed', 'free', 0.3, 75, [600, 2200]),
  'quick-decisions': m('quick-decisions', 'speed', 'free', 0.3, 90, [1000, 3500]),
  'shape-sort': m('shape-sort', 'speed', 'premium', 0.3, 90, [600, 2200]),
  'symbol-match': m('symbol-match', 'speed', 'premium', 0.3, 90, [900, 3500]),
  // Deep focus — speed never counts here.
  'sustained-attention': m('sustained-attention', 'deep', 'free', 0, 150),
  'focus-timer': m('focus-timer', 'deep', 'free', 0, 150),
  'read-remember': m('read-remember', 'deep', 'free', 0, 180),
  'mental-patience': m('mental-patience', 'deep', 'premium', 0, 240),
  'no-rush': m('no-rush', 'deep', 'premium', 0, 180),
};

export const ALL_GAMES: GameMeta[] = Object.values(CATALOG);

/**
 * Games where items appear or move on their own (a stream, a sequence shown for a moment). Some of them do not count
 * speed, but they are not untimed, so their intro must not say "No timer". Presentation only: scoring ignores this.
 */
export const PACED_GAMES: ReadonlySet<GameId> = new Set<GameId>([
  'moving-target',
  'number-memory',
  'spatial-memory',
  'sequence-memory',
  'visual-memory',
  'word-recall',
  'sustained-attention',
  'focus-timer',
]);

export function gamesForSkill(skill: Skill): GameMeta[] {
  return ALL_GAMES.filter((g) => g.skill === skill);
}

/** Per-age-group adjustments. Nobody is assumed to have the same speed or abilities. */
export interface AgeProfile {
  /** Multiplies every time limit and display duration. */
  timeScale: number;
  /** Starting level when no assessment was taken. */
  startLevel: number;
  /** Cloud accounts are not offered to children. */
  cloudAllowed: boolean;
  /** Suggested default text scale. */
  textScale: number;
}

export const AGE_PROFILES: Record<AgeGroup, AgeProfile> = {
  child: { timeScale: 1.5, startLevel: 1, cloudAllowed: false, textScale: 1.1 },
  teen: { timeScale: 1, startLevel: 2, cloudAllowed: true, textScale: 1 },
  adult: { timeScale: 1, startLevel: 2, cloudAllowed: true, textScale: 1 },
  senior: { timeScale: 1.6, startLevel: 1, cloudAllowed: true, textScale: 1.15 },
};

/**
 * Relaxed mode (a user setting) gives every time limit 50% more room, on top of
 * the age-group scale. It reuses the same `timeScale` the scoring already applies
 * per age group, so the scoring formula itself is unchanged: a response is judged
 * against a longer window. Off by default.
 */
export const RELAXED_TIME_FACTOR = 1.5;

export function timeScaleFor(ageGroup: AgeGroup | null, relaxed: boolean): number {
  const base = AGE_PROFILES[ageGroup ?? 'adult'].timeScale;
  return relaxed ? base * RELAXED_TIME_FACTOR : base;
}
