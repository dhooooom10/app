import { createRng } from '@/core/rng';

export const COLOR_KEYS = ['red', 'blue', 'green', 'orange', 'purple'] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];

export interface Params {
  trials: number;
  colors: ColorKey[];
  /** Share of trials where the word and its ink differ. */
  incongruent: number;
  /** Per-trial time limit (ms) or null for none. */
  limitMs: number | null;
  /** From level 8 some trials ask for the word's meaning instead of its ink (task switching). */
  switchRate: number;
}

export interface Trial {
  word: ColorKey;
  ink: ColorKey;
  ask: 'ink' | 'word';
  options: ColorKey[];
}

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const n = level <= 2 ? 3 : level <= 6 ? 4 : 5;
  return {
    trials: short ? 12 : 20,
    colors: COLOR_KEYS.slice(0, n) as ColorKey[],
    incongruent: Math.min(0.9, 0.3 + (level - 1) * 0.065),
    limitMs: level <= 2 ? null : Math.round((3600 - level * 200) * timeScale),
    switchRate: level >= 8 ? 0.25 : 0,
  };
}

export function makeTrials(p: Params, seed: number): Trial[] {
  const rng = createRng(seed);
  const trials: Trial[] = [];
  for (let i = 0; i < p.trials; i++) {
    const word = rng.pick(p.colors);
    const incongruent = rng.chance(p.incongruent);
    const ink = incongruent ? rng.pick(p.colors.filter((c) => c !== word)) : word;
    const ask = rng.chance(p.switchRate) ? 'word' : 'ink';
    trials.push({ word, ink, ask, options: rng.shuffle(p.colors) });
  }
  return trials;
}

export const answerFor = (t: Trial): ColorKey => (t.ask === 'ink' ? t.ink : t.word);
