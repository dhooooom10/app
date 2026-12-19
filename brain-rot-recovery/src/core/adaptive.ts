import { CATALOG, gamesForSkill } from './catalog';
import { clamp, mean } from './scoring';
import { MAX_LEVEL, MIN_LEVEL, type GameId, type ResultRecord, type Skill } from './types';

/**
 * Adaptive difficulty.
 *
 * Each game keeps a continuous level (1..10). After every play-through the level
 * moves by a small, bounded step that depends on:
 *  - accuracy and time (both folded into `performance`, see scoring.ts),
 *  - attempts/efficiency (games such as Memory Cards report flip efficiency as accuracy),
 *  - the difficulty already reached (steps shrink at high levels),
 *  - recent history (an average of the last plays prevents yo-yo jumps).
 * The level shown and played is the integer part.
 */
export interface AdaptState {
  level: number;
  plays: number;
  /** Last (up to) 3 performances, most recent last. */
  recent: number[];
}

export const RECENT_WINDOW = 3;

export const THRESHOLDS = {
  promote: 0.85,
  nudgeUp: 0.7,
  hold: 0.55,
  demote: 0.4,
} as const;

export function playLevel(state: AdaptState): number {
  return clamp(Math.floor(state.level), MIN_LEVEL, MAX_LEVEL);
}

export function initialState(level: number): AdaptState {
  return { level: clamp(level, MIN_LEVEL, MAX_LEVEL), plays: 0, recent: [] };
}

/** How much the level changes after one play-through. */
export function levelDelta(state: AdaptState, performance: number): number {
  const recent = [...state.recent, performance].slice(-RECENT_WINDOW);
  const avg = mean(recent);
  let delta: number;
  if (performance >= THRESHOLDS.promote) {
    // Two strong results in a row → a full level, otherwise half a level.
    delta = recent.length >= 2 && avg >= THRESHOLDS.promote ? 1 : 0.5;
  } else if (performance >= THRESHOLDS.nudgeUp) {
    delta = 0.25;
  } else if (performance >= THRESHOLDS.hold) {
    delta = 0;
  } else if (performance >= THRESHOLDS.demote) {
    delta = -0.5;
  } else {
    // Many mistakes: step down a full level only if it is a pattern, not a one-off.
    delta = recent.length >= 2 && avg < 0.5 ? -1 : -0.5;
  }
  // Climbing gets slower at the top of the scale.
  if (delta > 0 && state.level >= 7) delta *= 0.5;
  return delta;
}

export function applyResult(state: AdaptState, performance: number): AdaptState {
  const next = clamp(state.level + levelDelta(state, performance), MIN_LEVEL, MAX_LEVEL);
  return {
    level: Math.round(next * 100) / 100,
    plays: state.plays + 1,
    recent: [...state.recent, performance].slice(-RECENT_WINDOW),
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
