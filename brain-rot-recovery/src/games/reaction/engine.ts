import { createRng } from '@/core/rng';

export type Mode = 'simple' | 'gonogo' | 'choice';
export type Side = 'left' | 'right';

export interface Params {
  mode: Mode;
  trials: number;
  noGoShare: number;
  minWaitMs: number;
  maxWaitMs: number;
  /** Time to respond to a "go" signal (ms). */
  goWindowMs: number;
  /** How long a "don't tap" signal stays (ms); holding back that long is correct. */
  noGoWindowMs: number;
}

export interface Trial {
  waitMs: number;
  go: boolean;
  /** Choice mode only: where the signal appears (physical side). */
  side: Side | null;
}

const lvl = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const L = lvl(level);
  const mode: Mode = L <= 3 ? 'simple' : L <= 7 ? 'gonogo' : 'choice';
  return {
    mode,
    trials: mode === 'simple' ? (short ? 10 : 12) : short ? 10 : 15,
    noGoShare: mode === 'simple' ? 0 : mode === 'gonogo' ? 0.25 + ((L - 4) * 0.1) / 3 : 0.2,
    minWaitMs: 1200,
    maxWaitMs: 3500,
    goWindowMs: Math.round(2000 * timeScale),
    noGoWindowMs: Math.round(1500 * timeScale),
  };
}

export function makeTrials(p: Params, seed: number): Trial[] {
  const rng = createRng(seed);
  // A fixed number of no-go trials (never the first one), placed at random.
  const noGo = Math.round(p.noGoShare * p.trials);
  const kinds = [true, ...rng.shuffle(Array.from({ length: p.trials - 1 }, (_, i) => i >= noGo))];
  return kinds.map((go) => ({
    waitMs: rng.int(p.minWaitMs, p.maxWaitMs),
    go,
    side: p.mode === 'choice' && go ? (rng.chance(0.5) ? 'left' : 'right') : null,
  }));
}
