/** Shared domain types. This folder has no React / React Native imports. */

export const SKILLS = ['focus', 'memory', 'logic', 'speed', 'deep'] as const;
export type Skill = (typeof SKILLS)[number];

export const AGE_GROUPS = ['child', 'teen', 'adult', 'senior'] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

/**
 * Groups a person can pick. Version 1.0 is for ages 13 and over, so 'child' is not offered;
 * it stays in AgeGroup so stored profiles and the timing tables keep working unchanged.
 */
export const SELECTABLE_AGE_GROUPS: readonly AgeGroup[] = ['teen', 'adult', 'senior'];

/** Where a game was played from. */
export type PlayContext = 'free' | 'training' | 'assessment' | 'warmup';

export const GAME_IDS = [
  // Focus
  'spot-difference',
  'odd-one',
  'color-focus',
  'moving-target',
  'distraction',
  'selective-attention',
  // Memory
  'memory-cards',
  'number-memory',
  'sequence-memory',
  'visual-memory',
  'word-recall',
  'spatial-memory',
  // Logic
  'number-sequence',
  'pattern-recognition',
  'logic-puzzles',
  'missing-piece',
  'mental-math',
  'critical-thinking',
  // Processing speed
  'reaction',
  'number-compare',
  'shape-sort',
  'quick-decisions',
  'symbol-match',
  // Deep focus
  'focus-timer',
  'read-remember',
  'mental-patience',
  'sustained-attention',
  'no-rush',
] as const;
export type GameId = (typeof GAME_IDS)[number];

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 10;

/**
 * What a game reports when a play-through ends. Games only report raw facts;
 * scoring (performance, points, XP) is computed centrally in `scoring.ts` so
 * every game is judged by the same rules.
 */
export interface GameOutcome {
  /** Correct responses / solved items. */
  correct: number;
  /** Trials / items presented. */
  total: number;
  /** Actions taken where efficiency matters (e.g. card flips). Optional. */
  attempts?: number;
  /** Active play time in ms, excluding pauses. */
  durationMs: number;
  /** Response times of correct responses, for games where speed matters. */
  reactionTimesMs?: number[];
  /**
   * Accuracy in [0, 1] when it is not simply correct / total
   * (e.g. counting error, hits minus false alarms, flip efficiency).
   */
  accuracy?: number;
  /** Game-specific facts worth keeping (span reached, false alarms, ...). */
  details?: Record<string, number>;
}

/** One finished play-through, as stored in the database (append-only). */
export interface ResultRecord {
  id: string;
  gameId: GameId;
  skill: Skill;
  context: PlayContext;
  /** Integer difficulty level that was played (1..10). */
  level: number;
  correct: number;
  total: number;
  attempts: number | null;
  /** 0..1 */
  accuracy: number;
  /** 0..1 — accuracy, optionally blended with speed (never speed alone). */
  performance: number;
  /** Points shown to the player. */
  score: number;
  /** Base XP earned by this result (bonuses are derived, not stored). */
  xp: number;
  durationMs: number;
  meanRtMs: number | null;
  /** Epoch ms. */
  playedAt: number;
  /** Local calendar day (YYYY-MM-DD) in the player's timezone at play time. */
  localDate: string;
  /** Set when played as part of a daily plan. */
  planDate: string | null;
  planSlot: number | null;
  planSize: number | null;
}

export interface FocusSessionRecord {
  id: string;
  startedAt: number;
  plannedMs: number;
  actualMs: number;
  completed: boolean;
  localDate: string;
}
