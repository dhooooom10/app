import { clamp } from './scoring';
import { MAX_LEVEL, MIN_LEVEL, type AgeGroup, type GameId, type Skill } from './types';

/**
 * Initial assessment (≈ 5–7 minutes): one short task per skill.
 * Results are a *baseline inside the app*, never a diagnosis.
 */
export interface AssessmentTask {
  gameId: GameId;
  skill: Skill;
}

export const ASSESSMENT_TASKS: AssessmentTask[] = [
  { gameId: 'number-memory', skill: 'memory' },
  { gameId: 'color-focus', skill: 'focus' },
  { gameId: 'number-sequence', skill: 'logic' },
  { gameId: 'reaction', skill: 'speed' },
  { gameId: 'sustained-attention', skill: 'deep' },
];

/** The level each age group takes the assessment at. */
export const ASSESSMENT_LEVEL: Record<AgeGroup, number> = {
  child: 2,
  teen: 3,
  adult: 3,
  senior: 2,
};

/**
 * Starting level for a skill after the assessment: strong results start higher,
 * weak results start lower, so the first sessions are neither boring nor discouraging.
 */
export function baselineLevel(levelPlayed: number, performance: number): number {
  let delta: number;
  if (performance >= 0.9) delta = 2;
  else if (performance >= 0.75) delta = 1;
  else if (performance >= 0.55) delta = 0;
  else if (performance >= 0.35) delta = -1;
  else delta = -2;
  return clamp(levelPlayed + delta, MIN_LEVEL, MAX_LEVEL);
}

export type AssessmentBand = 'building' | 'steady' | 'strong';

/** A friendly, non-clinical description of a baseline result. */
export function band(performance: number): AssessmentBand {
  if (performance >= 0.75) return 'strong';
  if (performance >= 0.5) return 'steady';
  return 'building';
}
