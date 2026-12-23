import { CATALOG, gamesForSkill } from './catalog';
import { clamp, mean } from './scoring';
import { MAX_LEVEL, MIN_LEVEL, type GameId, type ResultRecord, type Skill } from './types';

/**
 * Adaptive difficulty: two in a row, up or down (the owner's 2-up / 2-down rule, approved 2026-12-23).
 *
 * Each game keeps a level (1..10). Performance folds accuracy and, where it counts, time (see scoring.ts).
 *  - Two strong results in a row (performance ≥ 0.85) raise the level by one.
 *  - Two weak results in a row (performance < 0.55) lower it by one.
 *  - A result in between is the comfortable zone: the level holds and either run starts again.
 * One result on its own never moves the level, so a lucky or a bad round does not change what comes next, and
 * after each step the count starts again. The level shown and played is the integer part.
 */
export interface AdaptState {
  level: number;
  plays: number;
  /** Strong results in a row (positive) or weak results in a row (negative) since the level last moved. */
  run: number;
}

export const THRESHOLDS = {
  strong: 0.85,
  weak: 0.55,
} as const;

/** Results in a row that move the level. */
export const RUN_TO_STEP = 2;

export function playLevel(state: AdaptState): number {
  return clamp(Math.floor(state.level), MIN_LEVEL, MAX_LEVEL);
}

export function initialState(level: number): AdaptState {
  return { level: clamp(level, MIN_LEVEL, MAX_LEVEL), plays: 0, run: 0 };
}

function nextRun(run: number, performance: number): number {
  if (performance >= THRESHOLDS.strong) return run > 0 ? run + 1 : 1;
  if (performance < THRESHOLDS.weak) return run < 0 ? run - 1 : -1;
  return 0;
}

/** How much the level changes after one play-through: +1, -1 or 0. */
export function levelDelta(state: AdaptState, performance: number): number {
  const run = nextRun(state.run, performance);
  if (run >= RUN_TO_STEP) return 1;
  if (run <= -RUN_TO_STEP) return -1;
  return 0;
}

export function applyResult(state: AdaptState, performance: number): AdaptState {
  const delta = levelDelta(state, performance);
  const next = clamp(state.level + delta, MIN_LEVEL, MAX_LEVEL);
  return {
    level: Math.round(next * 100) / 100,
    plays: state.plays + 1,
    run: delta === 0 ? nextRun(state.run, performance) : 0,
  };
}

/**
 * Starting level for a game that has never been played:
 * other games of the same skill → assessment baseline → age default.
 * Starting slightly below the skill average makes a new game feel fair.
 */
export function startingLevel(
  gameId: GameId,
  states: Partial<Record<GameId, AdaptState>>,
  baseline: Partial<Record<Skill, number>>,
  ageStartLevel: number,
): number {
  const skill = CATALOG[gameId].skill;
  const siblings = gamesForSkill(skill)
    .map((g) => states[g.id])
    .filter((s): s is AdaptState => !!s && s.plays > 0);
  if (siblings.length) {
    return clamp(Math.floor(mean(siblings.map((s) => s.level)) - 0.5), MIN_LEVEL, MAX_LEVEL);
  }
  const base = baseline[skill];
  if (typeof base === 'number') return clamp(base, MIN_LEVEL, MAX_LEVEL);
  return ageStartLevel;
}

/** The played level is authoritative: keep the fractional progress only if it is within that level. */
export function alignToPlayed(state: AdaptState, playedLevel: number): AdaptState {
  return { ...state, level: Math.max(playedLevel, Math.min(state.level, playedLevel + 0.99)) };
}

/** Replays every non-assessment result in order to rebuild per-game adaptive state. */
export function replayAdaptive(
  results: readonly ResultRecord[],
  baseline: Partial<Record<Skill, number>>,
  ageStartLevel: number,
): Partial<Record<GameId, AdaptState>> {
  const states: Partial<Record<GameId, AdaptState>> = {};
  for (const r of results) {
    if (r.context === 'assessment') continue;
    const current =
      states[r.gameId] ?? initialState(startingLevel(r.gameId, states, baseline, ageStartLevel));
    states[r.gameId] = applyResult(alignToPlayed(current, r.level), r.performance);
  }
  return states;
}

export function levelFor(
  gameId: GameId,
  states: Partial<Record<GameId, AdaptState>>,
  baseline: Partial<Record<Skill, number>>,
  ageStartLevel: number,
): number {
  const s = states[gameId];
  return s ? playLevel(s) : playLevel(initialState(startingLevel(gameId, states, baseline, ageStartLevel)));
}
