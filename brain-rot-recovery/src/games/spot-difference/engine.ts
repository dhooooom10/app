import { createRng } from '@/core/rng';

import type { ShapeKind } from '../kit/Shape';

export type GameColor = 'red' | 'blue' | 'green' | 'orange' | 'purple' | 'teal';
export type DiffKind = 'shape' | 'missing' | 'added' | 'color' | 'rotation';

export interface Item {
  kind: ShapeKind;
  color: GameColor;
  rotation: number;
}
export type Cell = Item | null;

export interface Params {
  rounds: number;
  grid: number;
  diffs: number;
  kinds: DiffKind[];
  limitMs: number;
}

export interface Round {
  grid: number;
  top: Cell[];
  bottom: Cell[];
  /** Cell indexes that differ between the panels. */
  diffs: number[];
  kinds: DiffKind[];
}

const lvl = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const L = lvl(level);
  return {
    rounds: short ? 2 : 3,
    grid: L <= 2 ? 3 : L <= 5 ? 4 : 5,
    diffs: 1 + Math.floor(L / 3),
    kinds: L >= 5 ? ['shape', 'missing', 'added', 'color', 'rotation'] : ['shape', 'missing', 'added'],
    limitMs: Math.round(60000 * timeScale),
  };
}

const KINDS: ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond', 'moon', 'cross'];
/** Shapes whose rotation by 90° or 180° is clearly visible. */
const ROTATABLE: ShapeKind[] = ['triangle', 'heart', 'moon'];
const COLORS: GameColor[] = ['blue', 'orange', 'green', 'purple', 'red', 'teal'];

export function sameCell(a: Cell, b: Cell) {
  if (a === null || b === null) return a === b;
  return a.kind === b.kind && a.color === b.color && a.rotation % 360 === b.rotation % 360;
}

export function makeRounds(p: Params, seed: number): Round[] {
  const rng = createRng(seed);
  const out: Round[] = [];
  const n = p.grid * p.grid;
  for (let r = 0; r < p.rounds; r++) {
    const top: Cell[] = Array.from({ length: n }, () =>
      rng.chance(0.7) ? { kind: rng.pick(KINDS), color: rng.pick(COLORS), rotation: 0 } : null,
    );
    // Guarantee at least two empty and enough filled cells for every kind of change.
    const order = rng.shuffle(Array.from({ length: n }, (_, i) => i));
    order.slice(0, 2).forEach((i) => (top[i] = null));
    order.slice(2, 2 + p.diffs + 1).forEach((i) => (top[i] ??= { kind: rng.pick(ROTATABLE), color: rng.pick(COLORS), rotation: 0 }));

    const bottom = top.map((c) => (c ? { ...c } : null));
    const used = new Set<number>();
    const kinds: DiffKind[] = [];
    const diffs: number[] = [];
    for (let d = 0; d < p.diffs; d++) {
      let kind = rng.pick(p.kinds);
      const free = (pred: (c: Cell) => boolean) => rng.shuffle(order.filter((i) => !used.has(i) && pred(top[i])));
      let pool = kind === 'added' ? free((c) => c === null) : kind === 'rotation' ? free((c) => !!c && ROTATABLE.includes(c.kind)) : free((c) => c !== null);
      if (!pool.length) {
        kind = 'shape';
        pool = free((c) => c !== null);
      }
      const i = pool[0];
      const cur = top[i];
      if (kind === 'added') bottom[i] = { kind: rng.pick(KINDS), color: rng.pick(COLORS), rotation: 0 };
      else if (kind === 'missing') bottom[i] = null;
      else if (kind === 'shape') bottom[i] = { ...cur!, kind: rng.pick(KINDS.filter((k) => k !== cur!.kind)) };
      else if (kind === 'color') bottom[i] = { ...cur!, color: rng.pick(COLORS.filter((c) => c !== cur!.color)) };
      else bottom[i] = { ...cur!, rotation: rng.pick([90, 180, 270]) };
      used.add(i);
      diffs.push(i);
      kinds.push(kind);
    }
    out.push({ grid: p.grid, top, bottom, diffs, kinds });
  }
  return out;
}

/** (found / total) reduced by 10 % per wrong tap. */
export function accuracyOf(found: number, total: number, wrongTaps: number) {
  if (total <= 0) return 0;
  return (found / total) * Math.max(0, 1 - 0.1 * wrongTaps);
}
