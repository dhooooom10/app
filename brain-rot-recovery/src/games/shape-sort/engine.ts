import { createRng } from '@/core/rng';

import type { ShapeKind } from '../kit/Shape';

export type Dim = 'color' | 'shape' | 'fill';
export type Category = 'blue' | 'orange' | 'round' | 'angular' | 'solid' | 'outline';
export type Side = 'left' | 'right';

export const CATEGORIES: Record<Dim, [Category, Category]> = {
  color: ['blue', 'orange'],
  shape: ['round', 'angular'],
  fill: ['solid', 'outline'],
};

export interface Stim {
  color: 'blue' | 'orange';
  kind: ShapeKind;
  outline: boolean;
}

export interface Trial {
  rule: Dim;
  stim: Stim;
  /** The rule changed with this trial (show a "new rule" banner). */
  switched: boolean;
}

export interface Params {
  trials: number;
  dims: number;
  /** Trials between rule changes, or null for a single rule. */
  switchEvery: number | null;
  limitMs: number;
  bannerMs: number;
}

export interface Session {
  /** Which category goes in which bin, per rule (fixed for the session). */
  bins: Record<Dim, Record<Side, Category>>;
  trials: Trial[];
}

const lvl = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const L = lvl(level);
  return {
    trials: short ? 14 : 24,
    dims: L <= 2 ? 1 : L <= 6 ? 2 : 3,
    switchEvery: L <= 2 ? null : Math.max(3, Math.round(8 - ((L - 3) * 5) / 7)),
    limitMs: Math.round((3500 - L * 150) * timeScale),
    bannerMs: Math.round(1200 * timeScale),
  };
}

const ANGULAR: ShapeKind[] = ['square', 'triangle', 'diamond', 'star', 'hexagon'];

export const categoryOf = (stim: Stim, dim: Dim): Category =>
  dim === 'color' ? stim.color : dim === 'shape' ? (stim.kind === 'circle' ? 'round' : 'angular') : stim.outline ? 'outline' : 'solid';

export function makeSession(p: Params, seed: number): Session {
  const rng = createRng(seed);
  const all: Dim[] = ['color', 'shape', 'fill'];
  const dims: Dim[] = p.dims === 1 ? [rng.pick(['color', 'shape'] as Dim[])] : p.dims === 2 ? rng.sample(all, 2) : rng.shuffle(all);
  const bins = Object.fromEntries(
    all.map((d) => {
      const [a, b] = rng.shuffle(CATEGORIES[d]);
      return [d, { left: a, right: b }];
    }),
  ) as Session['bins'];
  let rule = dims[0];
  const trials: Trial[] = [];
  for (let i = 0; i < p.trials; i++) {
    let switched = false;
    if (p.switchEvery && i > 0 && i % p.switchEvery === 0 && dims.length > 1) {
      rule = rng.pick(dims.filter((d) => d !== rule));
      switched = true;
    }
    const round = rng.chance(0.5);
    const stim: Stim = {
      color: rng.chance(0.5) ? 'blue' : 'orange',
      kind: round ? 'circle' : rng.pick(ANGULAR),
      outline: rng.chance(0.5),
    };
    trials.push({ rule, stim, switched });
  }
  return { bins, trials };
}

export function answerFor(session: Session, t: Trial): Side {
  return session.bins[t.rule].left === categoryOf(t.stim, t.rule) ? 'left' : 'right';
}
