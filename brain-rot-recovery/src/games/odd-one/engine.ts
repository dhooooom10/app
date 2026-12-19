import { createRng } from '@/core/rng';

import type { ShapeKind } from '../kit/Shape';

export type GameColor = 'red' | 'blue' | 'green' | 'orange' | 'purple' | 'teal' | 'pink' | 'gray';
export type Variant = 'shape' | 'color' | 'ring';

export interface Params {
  trials: number;
  /** Items per side (grid × grid). */
  grid: number;
  /** What makes the odd item different. */
  variant: Variant;
  /** Pairs are visually close (harder) rather than clearly different. */
  similar: boolean;
  /** Ring variant: angle between the odd ring's gap and the others' gaps (degrees). */
  ringDelta: number;
  /** Relative size of an item inside its cell (0..1). */
  itemScale: number;
  /** Per-trial time limit (ms). A timeout counts as a miss. */
  limitMs: number;
}

export interface Item {
  kind: ShapeKind;
  color: GameColor;
  rotation: number;
}

export interface Trial {
  grid: number;
  items: Item[];
  /** Index of the odd item. */
  odd: number;
}

const lvl = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const L = lvl(level);
  const base = { trials: short ? 8 : 12, limitMs: Math.round((9000 - L * 500) * timeScale), ringDelta: 0, itemScale: 0.8 };
  if (L <= 2) return { ...base, grid: 3, variant: 'shape', similar: L === 2 };
  if (L <= 4) return { ...base, grid: 4, variant: 'color', similar: L === 4 };
  if (L === 5) return { ...base, grid: 4, variant: 'ring', similar: false, ringDelta: 180 };
  if (L === 6) return { ...base, grid: 5, variant: 'ring', similar: false, ringDelta: 90 };
  if (L <= 8) return { ...base, grid: 5, variant: 'ring', similar: true, ringDelta: 90, itemScale: L === 7 ? 0.65 : 0.55 };
  return { ...base, grid: 6, variant: 'ring', similar: true, ringDelta: 45, itemScale: 0.6 };
}

const CLEAR_SHAPES: [ShapeKind, ShapeKind][] = [
  ['circle', 'square'],
  ['triangle', 'star'],
  ['heart', 'cross'],
  ['square', 'triangle'],
  ['star', 'circle'],
  ['cross', 'heart'],
];
const CLOSE_SHAPES: [ShapeKind, ShapeKind][] = [
  ['circle', 'hexagon'],
  ['square', 'diamond'],
  ['pentagon', 'hexagon'],
  ['star', 'cross'],
  ['circle', 'pentagon'],
];
const CLEAR_COLORS: [GameColor, GameColor][] = [
  ['blue', 'orange'],
  ['purple', 'green'],
  ['teal', 'red'],
  ['pink', 'blue'],
  ['orange', 'purple'],
];
const CLOSE_COLORS: [GameColor, GameColor][] = [
  ['blue', 'purple'],
  ['red', 'pink'],
  ['green', 'teal'],
  ['orange', 'red'],
  ['pink', 'purple'],
];
const PLAIN_COLORS: GameColor[] = ['blue', 'teal', 'purple', 'orange'];
const PLAIN_SHAPES: ShapeKind[] = ['circle', 'square', 'heart', 'star', 'hexagon'];

export function makeTrials(p: Params, seed: number): Trial[] {
  const rng = createRng(seed);
  const out: Trial[] = [];
  const n = p.grid * p.grid;
  for (let i = 0; i < p.trials; i++) {
    const odd = rng.int(0, n - 1);
    let normal: Item;
    let different: Item;
    if (p.variant === 'shape') {
      const pair = rng.shuffle(rng.pick(p.similar ? CLOSE_SHAPES : CLEAR_SHAPES));
      const color = rng.pick(PLAIN_COLORS);
      normal = { kind: pair[0], color, rotation: 0 };
      different = { kind: pair[1], color, rotation: 0 };
    } else if (p.variant === 'color') {
      const pair = rng.shuffle(rng.pick(p.similar ? CLOSE_COLORS : CLEAR_COLORS));
      const kind = rng.pick(PLAIN_SHAPES);
      normal = { kind, color: pair[0], rotation: 0 };
      different = { kind, color: pair[1], rotation: 0 };
    } else {
      const step = p.ringDelta < 90 ? 45 : 90;
      const rotation = rng.int(0, 360 / step - 1) * step;
      const oddRotation = (rotation + (rng.chance(0.5) ? p.ringDelta : 360 - p.ringDelta)) % 360;
      normal = { kind: 'ring', color: 'blue', rotation };
      different = { kind: 'ring', color: 'blue', rotation: oddRotation };
    }
    const items = Array.from({ length: n }, (_, k) => (k === odd ? different : normal));
    out.push({ grid: p.grid, items, odd });
  }
  return out;
}

/** Two items look the same (used by tests to prove exactly one item is odd). */
export const sameItem = (a: Item, b: Item) => a.kind === b.kind && a.color === b.color && a.rotation % 360 === b.rotation % 360;
