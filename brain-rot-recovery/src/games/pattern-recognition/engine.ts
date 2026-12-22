import { createRng, type Rng } from '@/core/rng';

export type FigKind = 'circle' | 'square' | 'triangle' | 'diamond' | 'star' | 'hexagon' | 'cross' | 'heart' | 'moon' | 'arrow';
/** Colour set chosen to avoid red/green pairs. */
export const FIG_COLORS = ['blue', 'orange', 'purple', 'teal', 'red'] as const;
export type FigColor = (typeof FIG_COLORS)[number];
export type Size = 0 | 1 | 2;
export type Attr = 'kind' | 'color' | 'rotation' | 'count' | 'size';

export interface Figure {
  kind: FigKind;
  color: FigColor;
  /** Degrees clockwise, 0..359. */
  rotation: number;
  /** Number of marks in the panel, 1..5. */
  count: number;
  size: Size;
}

export interface Params {
  items: number;
  /** How many attributes change from figure to figure. */
  attrs: number;
  pool: Attr[];
  rotStep: 45 | 90;
  /** Allow cycles of length 3 (A B C A → B). */
  cycle3: boolean;
}

export interface Item {
  /** The four figures shown in order. */
  figures: Figure[];
  answer: Figure;
  /** Four options; each wrong one differs from the answer in exactly one attribute. */
  options: Figure[];
  changing: Attr[];
}

/** Kinds whose orientation is always visible (used when rotation changes). */
const ORIENTED: FigKind[] = ['arrow', 'triangle', 'heart', 'moon'];
const ANY_KIND: FigKind[] = ['circle', 'square', 'triangle', 'diamond', 'star', 'hexagon', 'cross', 'heart', 'moon', 'arrow'];
/** Rotation that maps the drawing onto itself (0 = every rotation looks the same). */
const SYMMETRY: Record<FigKind, number> = {
  circle: 0,
  square: 90,
  diamond: 90,
  cross: 90,
  hexagon: 60,
  star: 72,
  triangle: 360,
  heart: 360,
  moon: 360,
  arrow: 360,
};
export const MAX_COUNT = 5;

export const toLevel = (level: number) => Math.min(10, Math.max(1, Math.round(level)));

export function paramsFor(level: number, short: boolean, _timeScale = 1): Params {
  const L = toLevel(level);
  return {
    items: short ? 6 : 8,
    attrs: L <= 3 ? 1 : L <= 6 ? 2 : 3,
    pool: L <= 3 ? ['color', 'rotation', 'count'] : ['color', 'rotation', 'count', 'size', 'kind'],
    rotStep: L >= 7 ? 45 : 90,
    cycle3: L >= 7,
  };
}

const mod = (a: number, m: number) => ((a % m) + m) % m;

/** Identity of a figure as the eye sees it (rotations that look identical collapse). */
export function figKey(f: Figure): string {
  const sym = SYMMETRY[f.kind];
  const rot = sym === 0 ? 0 : mod(f.rotation, sym);
  return `${f.kind}|${f.color}|${rot}|${f.count}|${f.size}`;
}

export function differingAttrs(a: Figure, b: Figure): Attr[] {
  return (['kind', 'color', 'rotation', 'count', 'size'] as const).filter((k) => a[k] !== b[k]);
}

const POSITIONS = [0, 1, 2, 3, 4];
const cycle = <T>(vals: T[]): T[] => POSITIONS.map((i) => vals[i % vals.length]);
const constant = <T>(v: T): T[] => POSITIONS.map(() => v);

function makeItem(p: Params, rng: Rng): Item {
  const changing = rng.sample(p.pool, p.attrs);
  const varies = (a: Attr) => changing.includes(a);
  const cycleLen = () => (p.cycle3 && rng.chance(0.6) ? 3 : 2);
  const kinds = varies('rotation') ? ORIENTED : ANY_KIND;

  const kindT = varies('kind') ? cycle(rng.sample(kinds, cycleLen())) : constant(rng.pick(kinds));
  // When colour is not part of the rule, every figure is blue, the Logic category's own colour family, rather than a
  // colour that belongs to another category. The pick still draws from the generator, so everything else about the
  // puzzle (rule, shapes, rotations, counts, answer and wrong options) comes out exactly as before.
  let colorT: FigColor[];
  if (varies('color')) colorT = cycle(rng.sample(FIG_COLORS, cycleLen()));
  else {
    rng.pick(FIG_COLORS);
    colorT = constant<FigColor>('blue');
  }

  let rotT: number[];
  if (varies('rotation')) {
    const step = p.rotStep * (rng.chance(0.5) ? 1 : -1);
    const r0 = rng.int(0, 360 / p.rotStep - 1) * p.rotStep;
    rotT = POSITIONS.map((i) => mod(r0 + i * step, 360));
  } else rotT = constant(rng.pick([0, 90, 180, 270]));

  let countT: number[];
  if (varies('count')) {
    const modes = p.attrs === 1 ? ['up', 'down'] : p.cycle3 ? ['up', 'down', 'cycle2', 'cycle3'] : ['up', 'down', 'cycle2'];
    const mode = rng.pick(modes);
    if (mode === 'up') countT = [1, 2, 3, 4, 5];
    else if (mode === 'down') countT = [5, 4, 3, 2, 1];
    else countT = cycle(rng.sample([1, 2, 3, 4], mode === 'cycle3' ? 3 : 2));
  } else countT = constant(rng.int(1, 3));

  const sizeT: Size[] = varies('size') ? cycle(rng.sample<Size>([0, 1, 2], cycleLen())) : constant(rng.pick<Size>([1, 2]));

  const seq: Figure[] = POSITIONS.map((i) => ({
    kind: kindT[i],
    color: colorT[i],
    rotation: rotT[i],
    count: countT[i],
    size: sizeT[i],
  }));
  const answer = seq[4];
  return { figures: seq.slice(0, 4), answer, options: rng.shuffle([answer, ...distractors(answer, seq, changing, p, rng)]), changing };
}

/** Wrong options: the answer with exactly one attribute changed, all visibly different. */
function distractors(answer: Figure, seq: Figure[], changing: Attr[], p: Params, rng: Rng): Figure[] {
  const seen = (attr: Attr) => [...new Set(seq.slice(0, 4).map((f) => f[attr]))];
  const variants = (attr: Attr): Figure[] => {
    const vals: unknown[] = (() => {
      switch (attr) {
        case 'color':
          return [...rng.shuffle(seen('color')), ...rng.shuffle(FIG_COLORS)];
        case 'kind':
          return [...rng.shuffle(seen('kind')), ...rng.shuffle(changing.includes('rotation') ? ORIENTED : ANY_KIND)];
        case 'rotation':
          return rng.shuffle([p.rotStep, -p.rotStep, 90, -90, 180]).map((d) => mod(answer.rotation + d, 360));
        case 'count':
          return rng.shuffle([answer.count - 1, answer.count + 1]).filter((n) => n >= 1 && n <= MAX_COUNT);
        case 'size':
          return rng.shuffle([0, 1, 2]);
      }
    })();
    return vals.map((v) => ({ ...answer, [attr]: v }) as Figure);
  };

  const keys = new Set([figKey(answer)]);
  const out: Figure[] = [];
  const add = (f: Figure) => {
    const k = figKey(f);
    if (out.length >= 3 || keys.has(k)) return false;
    keys.add(k);
    out.push(f);
    return true;
  };
  // One plausible confusion per changing attribute first, then anything else.
  for (const attr of rng.shuffle(changing)) variants(attr).some(add);
  const others = rng.shuffle((['color', 'kind', 'rotation', 'count', 'size'] as Attr[]).filter((a) => !changing.includes(a)));
  for (const attr of [...rng.shuffle(changing), ...others]) for (const f of variants(attr)) add(f);
  return out;
}

export function makeItems(p: Params, seed: number): Item[] {
  const rng = createRng(seed);
  return Array.from({ length: p.items }, (_, i) => makeItem(p, rng.fork(i)));
}
