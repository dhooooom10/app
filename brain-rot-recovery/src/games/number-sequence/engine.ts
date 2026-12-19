import { createRng, type Rng } from '@/core/rng';

/** Rule families, roughly ordered by difficulty. */
export type Family =
  | 'add'
  | 'sub'
  | 'addBig'
  | 'mul'
  | 'alt'
  | 'square'
  | 'pronic'
  | 'cube'
  | 'step'
  | 'fib'
  | 'affine'
  | 'interleave'
  | 'altOps'
  | 'second';

const BY_LEVEL: Family[][] = [
  [],
  ['add'], // 1: +k
  ['add', 'sub'], // 2: +k or −k
  ['mul', 'addBig'], // 3: ×2 / ×3 or a larger +k
  ['alt'], // 4: alternating +a, +b
  ['square', 'pronic', 'cube'], // 5: n², n(n+1), n³
  ['step'], // 6: growing step +1, +2, +3…
  ['fib'], // 7: each term = sum of the two before
  ['affine', 'interleave'], // 8: ×k + c, or two sequences woven together
  ['altOps'], // 9: two operations in turn (×2, −1)
  ['step', 'fib', 'affine', 'interleave', 'altOps', 'second'], // 10: mixed
];

export interface Params {
  level: number;
  items: number;
  families: Family[];
  /** Easier families mixed in now and then for variety. */
  review: Family[];
  /** From level 6 the gap can be anywhere, not only at the end. */
  hiddenAnywhere: boolean;
}

export interface Item {
  family: Family;
  /** The full sequence, including the hidden term. */
  terms: number[];
  hidden: number;
  answer: number;
  /** Four distinct options, exactly one of which fits a rule. */
  options: number[];
}

export const toLevel = (level: number) => Math.min(10, Math.max(1, Math.round(level)));

export function paramsFor(level: number, short: boolean, _timeScale = 1): Params {
  const L = toLevel(level);
  return {
    level: L,
    items: short ? 6 : 8,
    families: BY_LEVEL[L],
    review: L >= 3 ? BY_LEVEL[L - 1] : [],
    hiddenAnywhere: L >= 6,
  };
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Builds a full sequence for a family. Returns null if a random draw is unusable (retry). */
function generate(f: Family, rng: Rng): number[] | null {
  const n = f === 'interleave' || f === 'altOps' ? 6 : 5;
  const growing = (s0: number, d0: number, c: number) => {
    const out = [s0];
    for (let i = 1; i < n; i++) out.push(out[i - 1] + d0 + (i - 1) * c);
    return out;
  };
  switch (f) {
    case 'add': {
      const k = rng.int(1, 5);
      const s0 = rng.int(1, 20);
      return range(n).map((i) => s0 + i * k);
    }
    case 'sub': {
      const k = rng.int(2, 9);
      const s0 = k * (n - 1) + rng.int(1, 20);
      return range(n).map((i) => s0 - i * k);
    }
    case 'addBig': {
      const k = rng.int(6, 15);
      const s0 = rng.int(5, 50);
      return range(n).map((i) => s0 + i * k);
    }
    case 'mul': {
      const r = rng.pick([2, 3]);
      const s0 = r === 2 ? rng.int(1, 6) : rng.int(1, 3);
      return range(n).map((i) => s0 * r ** i);
    }
    case 'alt': {
      const down = rng.chance(0.5);
      const a = down ? rng.int(3, 9) : rng.int(1, 9);
      let b = down ? rng.int(1, a - 1) : rng.int(1, 9);
      if (!down && b === a) b = (a % 9) + 1;
      const d = [a, down ? -b : b];
      const out = [rng.int(b + 1, 30)];
      for (let i = 1; i < n; i++) out.push(out[i - 1] + d[(i - 1) % 2]);
      return out;
    }
    case 'square': {
      const n0 = rng.int(1, 6);
      return range(n).map((i) => (n0 + i) ** 2);
    }
    case 'pronic': {
      const n0 = rng.int(1, 5);
      return range(n).map((i) => (n0 + i) * (n0 + i + 1));
    }
    case 'cube': {
      const n0 = rng.int(1, 3);
      return range(n).map((i) => (n0 + i) ** 3);
    }
    case 'step':
      return growing(rng.int(1, 20), rng.int(1, 4), rng.int(1, 3));
    case 'second':
      return growing(rng.int(1, 10), rng.int(1, 5), rng.int(2, 4));
    case 'fib': {
      const out = [rng.int(1, 6), rng.int(1, 9)];
      for (let i = 2; i < n; i++) out.push(out[i - 1] + out[i - 2]);
      return out;
    }
    case 'affine': {
      const k = rng.pick([2, 3]);
      const c = rng.pick([-1, 1, 2, 3]);
      const out = [k === 2 ? rng.int(2, 6) : rng.int(1, 3)];
      for (let i = 1; i < n; i++) out.push(out[i - 1] * k + c);
      return out;
    }
    case 'interleave': {
      const a0 = rng.int(1, 12);
      const da = rng.int(2, 6);
      const b0 = rng.int(20, 40);
      let db = rng.chance(0.6) ? -rng.int(2, 6) : rng.int(2, 6);
      if (db === da) db += 1;
      return range(n).map((i) => (i % 2 === 0 ? a0 + (i / 2) * da : b0 + ((i - 1) / 2) * db));
    }
    case 'altOps': {
      const PAIRS: [Op, Op][] = [
        [['*', 2], ['+', -1]],
        [['*', 2], ['+', 1]],
        [['*', 2], ['+', -2]],
        [['*', 3], ['+', -1]],
        [['*', 3], ['+', -2]],
        [['+', 3], ['*', 2]],
        [['+', 2], ['*', 2]],
        [['+', -1], ['*', 2]],
        [['+', 4], ['*', 2]],
        [['*', 2], ['+', 3]],
      ];
      const ops = rng.pick(PAIRS);
      const out = [rng.int(1, 6)];
      for (let i = 1; i < n; i++) out.push(apply(ops[(i - 1) % 2], out[i - 1]));
      const ok = out.every((v, i) => v > 0 && v <= 999 && (i === 0 || v !== out[i - 1]));
      return ok ? out : null;
    }
  }
}

type Op = ['+' | '*', number];
const apply = ([kind, v]: Op, x: number) => (kind === '+' ? x + v : x * v);

// ---------------------------------------------------------------------------
// Rule checkers. A distractor is only allowed if the sequence completed with it
// fits none of these rules, so exactly one option can be defended.

const diffs = (s: number[]) => s.slice(1).map((v, i) => v - s[i]);
const allEqual = (a: number[]) => a.every((v) => v === a[0]);

/** s[i+1] = k·s[i] + c with integer k (covers +k, −k, ×k and ×k+c). */
function isAffine(s: number[]): boolean {
  if (s[1] === s[0]) return allEqual(s);
  const k = (s[2] - s[1]) / (s[1] - s[0]);
  if (!Number.isInteger(k)) return false;
  const c = s[1] - k * s[0];
  return s.every((v, i) => i === 0 || v === k * s[i - 1] + c);
}

/** Differences repeat with period 2 (+a, +b, +a, +b…). */
function isAltDiff(s: number[]): boolean {
  const d = diffs(s);
  return d.every((v, i) => i < 2 || v === d[i - 2]);
}

/** Differences grow by a constant (+1, +2, +3…, squares, n(n+1)…). */
const isSecondDiff = (s: number[]) => allEqual(diffs(diffs(s)));

function isCubes(s: number[]): boolean {
  const n0 = Math.round(Math.cbrt(s[0]));
  return n0 >= 1 && s.every((v, i) => v === (n0 + i) ** 3);
}

const isFib = (s: number[]) => s.every((v, i) => i < 2 || v === s[i - 1] + s[i - 2]);

/** Two arithmetic sequences woven together (needs ≥ 3 terms in each). */
function isInterleaved(s: number[]): boolean {
  if (s.length < 6) return false;
  const evens = s.filter((_, i) => i % 2 === 0);
  const odds = s.filter((_, i) => i % 2 === 1);
  return allEqual(diffs(evens)) && allEqual(diffs(odds));
}

/** One operation (+d or ×m) on even steps, another on odd steps. */
function isAltOps(s: number[]): boolean {
  const steps = diffs(s).map((_, i) => [s[i], s[i + 1]] as const);
  const consistent = (pairs: (readonly [number, number])[]) => {
    if (pairs.length <= 1) return true;
    const [x, y] = pairs[0];
    const add = pairs.every(([a, b]) => b - a === y - x);
    const mul = x !== 0 && y % x === 0 && pairs.every(([a, b]) => b === (a * y) / x);
    return add || mul;
  };
  return consistent(steps.filter((_, i) => i % 2 === 0)) && consistent(steps.filter((_, i) => i % 2 === 1));
}

export function fitsAnyRule(s: number[]): boolean {
  return isAffine(s) || isAltDiff(s) || isSecondDiff(s) || isCubes(s) || isFib(s) || isInterleaved(s) || isAltOps(s);
}

const withValue = (terms: number[], at: number, v: number) => terms.map((t, i) => (i === at ? v : t));

function distractors(terms: number[], hidden: number, rng: Rng): number[] {
  const answer = terms[hidden];
  const n = terms.length;
  const chosen: number[] = [];
  const ok = (x: number) =>
    Number.isInteger(x) && x > 0 && x !== answer && !chosen.includes(x) && !fitsAnyRule(withValue(terms, hidden, x));

  // Typical mistakes: continuing with the neighbouring difference, or averaging the neighbours.
  const plausible: number[] = [];
  if (hidden === n - 1) {
    plausible.push(2 * terms[n - 2] - terms[n - 3], terms[n - 2] + (terms[n - 3] - terms[n - 4]));
  } else if (hidden === 0) {
    plausible.push(2 * terms[1] - terms[2]);
  } else {
    plausible.push(Math.round((terms[hidden - 1] + terms[hidden + 1]) / 2));
    if (hidden >= 2) plausible.push(2 * terms[hidden - 1] - terms[hidden - 2]);
    if (hidden <= n - 3) plausible.push(2 * terms[hidden + 1] - terms[hidden + 2]);
  }
  const neighbour = hidden > 0 ? terms[hidden - 1] : terms[1];
  const step = Math.max(1, Math.abs(answer - neighbour));
  const near = [1, -1, 2, -2, step, -step, 10, -10, 3, -3].map((d) => answer + d);

  for (const x of rng.shuffle(plausible)) if (chosen.length < 1 && ok(x)) chosen.push(x);
  for (const x of rng.shuffle(near)) if (chosen.length < 3 && ok(x)) chosen.push(x);
  for (let d = 4; chosen.length < 3 && d < 200; d++) {
    for (const x of [answer + d, answer - d]) if (chosen.length < 3 && ok(x)) chosen.push(x);
  }
  return chosen;
}

export function makeItems(p: Params, seed: number): Item[] {
  const rng = createRng(seed);
  const items: Item[] = [];
  let last: Family | null = null;
  for (let i = 0; i < p.items; i++) {
    const r = rng.fork(i);
    const pool = p.review.length > 0 && r.chance(0.25) ? p.review : p.families;
    let family = r.pick(pool);
    if (pool.length > 1 && family === last) family = r.pick(pool);
    let terms = generate(family, r);
    for (let tries = 0; !terms && tries < 50; tries++) terms = generate(family, r);
    if (!terms) throw new Error(`number-sequence: cannot generate ${family}`);
    const hidden = p.hiddenAnywhere ? r.int(0, terms.length - 1) : terms.length - 1;
    const answer = terms[hidden];
    items.push({ family, terms, hidden, answer, options: r.shuffle([answer, ...distractors(terms, hidden, r)]) });
    last = family;
  }
  return items;
}
