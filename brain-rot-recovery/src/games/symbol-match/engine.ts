import { createRng, type Rng } from '@/core/rng';

import type { ShapeKind } from '../kit/Shape';

export type SymColor = 'blue' | 'purple' | 'red' | 'pink' | 'green' | 'teal' | 'orange';
export type DiffKind = 'shape' | 'rotation' | 'swap' | 'ringGap' | 'color';

export interface Sym {
  kind: ShapeKind;
  color: SymColor;
  rotation: number;
}

export interface Trial {
  top: Sym[];
  bottom: Sym[];
  same: boolean;
  diff: DiffKind | null;
  /** Positions that differ (empty when same). */
  changed: number[];
}

export interface Params {
  trials: number;
  count: number;
  kinds: DiffKind[];
  ringDelta: number;
  limitMs: number;
}

const lvl = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const L = lvl(level);
  return {
    trials: short ? 12 : 20,
    count: 2 + Math.floor(L / 2),
    kinds: L <= 3 ? ['shape'] : L <= 7 ? ['rotation', 'swap'] : ['ringGap', 'color'],
    ringDelta: L >= 9 ? 45 : 90,
    limitMs: Math.round((5000 - L * 250) * timeScale),
  };
}

const POOL: ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond', 'hexagon', 'cross', 'moon', 'pentagon'];
/** Shapes whose rotation is clearly visible. */
const ROTATABLE: ShapeKind[] = ['triangle', 'heart', 'moon', 'arrow', 'pentagon'];
const COLORS: SymColor[] = ['blue', 'purple', 'red', 'pink', 'green', 'teal', 'orange'];
const SIMILAR: Record<SymColor, SymColor> = { blue: 'purple', purple: 'blue', red: 'pink', pink: 'red', green: 'teal', teal: 'green', orange: 'red' };

export const sameSym = (a: Sym, b: Sym) => a.kind === b.kind && a.color === b.color && a.rotation % 360 === b.rotation % 360;
export const sameRow = (a: Sym[], b: Sym[]) => a.length === b.length && a.every((s, i) => sameSym(s, b[i]));

function makeRow(p: Params, rng: Rng): Sym[] {
  const color = () => rng.pick(COLORS);
  if (p.kinds.includes('shape')) return rng.sample(POOL, p.count).map((kind) => ({ kind, color: color(), rotation: 0 }));
  if (p.kinds.includes('rotation')) {
    // At least two rotation-sensitive symbols, all kinds distinct.
    const rot = rng.sample(ROTATABLE, Math.min(ROTATABLE.length, Math.max(2, Math.ceil(p.count / 2))));
    const rest = rng.sample(
      POOL.filter((k) => !rot.includes(k)),
      p.count - rot.length,
    );
    return rng.shuffle([...rot, ...rest]).map((kind) => ({
      kind,
      color: color(),
      rotation: ROTATABLE.includes(kind) ? rng.int(0, 3) * 90 : 0,
    }));
  }
  // Subtle level: half Landolt rings, half coloured shapes.
  const rings = Math.max(1, Math.floor(p.count / 2));
  const shapes = rng.sample(POOL, p.count - rings).map((kind) => ({ kind, color: color(), rotation: 0 }));
  const ringSyms = Array.from({ length: rings }, () => ({ kind: 'ring' as ShapeKind, color: color(), rotation: rng.int(0, 7) * 45 }));
  return rng.shuffle([...shapes, ...ringSyms]);
}

function applyDiff(row: Sym[], kind: DiffKind, p: Params, rng: Rng): { row: Sym[]; changed: number[] } {
  const out = row.map((s) => ({ ...s }));
  const pickIndex = (pred: (s: Sym) => boolean) => rng.pick(out.map((s, i) => (pred(s) ? i : -1)).filter((i) => i >= 0));
  switch (kind) {
    case 'shape': {
      const i = rng.int(0, out.length - 1);
      out[i].kind = rng.pick(POOL.filter((k) => !row.some((s) => s.kind === k)));
      return { row: out, changed: [i] };
    }
    case 'rotation': {
      const i = pickIndex((s) => ROTATABLE.includes(s.kind));
      out[i].rotation = (out[i].rotation + rng.pick([90, 180, 270])) % 360;
      return { row: out, changed: [i] };
    }
    case 'swap': {
      const i = rng.int(0, out.length - 2);
      [out[i], out[i + 1]] = [out[i + 1], out[i]];
      return { row: out, changed: [i, i + 1] };
    }
    case 'ringGap': {
      const i = pickIndex((s) => s.kind === 'ring');
      out[i].rotation = (out[i].rotation + (rng.chance(0.5) ? p.ringDelta : 360 - p.ringDelta)) % 360;
      return { row: out, changed: [i] };
    }
    case 'color': {
      const i = pickIndex((s) => s.kind !== 'ring');
      out[i].color = SIMILAR[out[i].color];
      return { row: out, changed: [i] };
    }
  }
}

export function makeTrials(p: Params, seed: number): Trial[] {
  const rng = createRng(seed);
  const sameCount = Math.floor(p.trials / 2);
  const flags = rng.shuffle(Array.from({ length: p.trials }, (_, i) => i < sameCount));
  return flags.map((same) => {
    const top = makeRow(p, rng);
    if (same) return { top, bottom: top.map((s) => ({ ...s })), same, diff: null, changed: [] };
    const diff = rng.pick(p.kinds);
    const { row, changed } = applyDiff(top, diff, p, rng);
    return { top, bottom: row, same, diff, changed };
  });
}
