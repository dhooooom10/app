import { createRng, type Rng } from '@/core/rng';

export const KINDS = ['arith', 'compare', 'category', 'parity', 'shape'] as const;
export type Kind = (typeof KINDS)[number];

/** Polygons whose sides are easy to count. */
export const SIDES = { triangle: 3, square: 4, diamond: 4, pentagon: 5, hexagon: 6 } as const;
export type SidedShape = keyof typeof SIDES;

/** Shape of the fact table in strings.ts (checked by a test). */
export const FACT_CATEGORIES = 5;
export const FACT_ITEMS = 6;

export type Statement =
  | { kind: 'arith'; a: number; op: '+' | '−' | '×'; b: number; shown: number; truth: boolean }
  | { kind: 'compare'; a: number; op: '>' | '<'; b: number; truth: boolean }
  | { kind: 'parity'; n: number; claim: 'even' | 'odd'; truth: boolean }
  /** item = index inside its category's list; cat = the category it really belongs to; claimed = the category in the sentence */
  | { kind: 'category'; cat: number; item: number; claimed: number; truth: boolean }
  | { kind: 'shape'; shape: SidedShape; sides: number; truth: boolean };

export interface Params {
  trials: number;
  limitMs: number;
  kinds: Kind[];
  /** 1..5: how hard the numbers are. */
  tier: number;
}

const lv = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const l = lv(level);
  return {
    trials: short ? 12 : 20,
    limitMs: Math.round(Math.max(2000, 5000 - l * 300) * timeScale),
    kinds: l <= 2 ? ['arith', 'compare', 'category'] : [...KINDS],
    tier: Math.ceil(l / 2),
  };
}

function arith(rng: Rng, tier: number, truth: boolean): Statement {
  let a: number;
  let b: number;
  let op: '+' | '−' | '×';
  const mix = rng.next();
  if (tier === 1) {
    [a, b, op] = [rng.int(1, 9), rng.int(1, 9), '+'];
  } else if (tier === 2) {
    if (mix < 0.5) [a, b, op] = [rng.int(2, 30), rng.int(2, 20), '+'];
    else [a, b, op] = [rng.int(10, 50), rng.int(1, 9), '−'];
  } else if (tier === 3) {
    if (mix < 0.35) [a, b, op] = [rng.int(12, 60), rng.int(11, 39), '+'];
    else if (mix < 0.65) [a, b, op] = [rng.int(30, 90), rng.int(11, 29), '−'];
    else [a, b, op] = [rng.int(2, 5), rng.int(2, 9), '×'];
  } else if (tier === 4) {
    if (mix < 0.5) [a, b, op] = [rng.int(3, 9), rng.int(3, 9), '×'];
    else if (mix < 0.75) [a, b, op] = [rng.int(25, 99), rng.int(15, 99), '+'];
    else [a, b, op] = [rng.int(50, 99), rng.int(12, 49), '−'];
  } else {
    if (mix < 0.5) [a, b, op] = [rng.int(11, 25), rng.int(3, 9), '×'];
    else if (mix < 0.75) [a, b, op] = [rng.int(120, 600), rng.int(35, 99), '+'];
    else [a, b, op] = [rng.int(200, 900), rng.int(35, 99), '−'];
  }
  const value = op === '+' ? a + b : op === '−' ? a - b : a * b;
  let shown = value;
  if (!truth) {
    // plausible slips: off by one or two, or by ten; for products, one row of the table
    const deltas = op === '×' ? [a, b, 1, 2] : tier >= 3 ? [1, 2, 10] : [1, 2];
    for (let guard = 0; shown === value || shown < 0; guard++) {
      shown = value + rng.pick(deltas) * (rng.chance(0.5) ? 1 : -1);
      if (guard > 10) shown = value + 1;
    }
  }
  return { kind: 'arith', a, op, b, shown, truth };
}

function compare(rng: Rng, tier: number, truth: boolean): Statement {
  const hi = [20, 99, 999, 999, 9999][tier - 1];
  const a = rng.int(1, hi);
  let b = a;
  while (b === a) {
    // from tier 3 the numbers are close (e.g. 487 vs 478), which needs a real look
    b = tier >= 3 && rng.chance(0.6) ? Math.max(1, a + rng.int(-30, 30)) : rng.int(1, hi);
  }
  const op: '>' | '<' = (a > b) === truth ? '>' : '<';
  return { kind: 'compare', a, op, b, truth };
}

function parity(rng: Rng, tier: number, truth: boolean): Statement {
  const n = tier <= 2 ? rng.int(2, 30) : tier <= 4 ? rng.int(11, 199) : rng.int(101, 999);
  const actual = n % 2 === 0 ? 'even' : 'odd';
  return { kind: 'parity', n, claim: truth ? actual : actual === 'even' ? 'odd' : 'even', truth };
}

function category(rng: Rng, truth: boolean): Statement {
  const cat = rng.int(0, FACT_CATEGORIES - 1);
  const item = rng.int(0, FACT_ITEMS - 1);
  const claimed = truth ? cat : (cat + rng.int(1, FACT_CATEGORIES - 1)) % FACT_CATEGORIES;
  return { kind: 'category', cat, item, claimed, truth };
}

function shape(rng: Rng, truth: boolean): Statement {
  const s = rng.pick(Object.keys(SIDES) as SidedShape[]);
  const real = SIDES[s];
  const sides = truth ? real : real + (real === 3 || rng.chance(0.5) ? 1 : -1);
  return { kind: 'shape', shape: s, sides, truth };
}

export function makeTrials(p: Params, seed: number): Statement[] {
  const rng = createRng(seed);
  // exactly half true, in random order: guessing or always answering "true" scores 50%
  const truths = rng.shuffle(Array.from({ length: p.trials }, (_, i) => i < p.trials / 2));
  let prev: Kind | null = null;
  return truths.map((truth) => {
    let kind = rng.pick(p.kinds);
    if (kind === prev && p.kinds.length > 1) kind = rng.pick(p.kinds);
    prev = kind;
    switch (kind) {
      case 'arith':
        return arith(rng, p.tier, truth);
      case 'compare':
        return compare(rng, p.tier, truth);
      case 'parity':
        return parity(rng, p.tier, truth);
      case 'category':
        return category(rng, truth);
      case 'shape':
        return shape(rng, truth);
    }
  });
}

/** Re-checks a statement from its parts (used by tests to make sure every "truth" flag is honest). */
export function isTrue(s: Statement): boolean {
  switch (s.kind) {
    case 'arith':
      return (s.op === '+' ? s.a + s.b : s.op === '−' ? s.a - s.b : s.a * s.b) === s.shown;
    case 'compare':
      return s.op === '>' ? s.a > s.b : s.a < s.b;
    case 'parity':
      return (s.n % 2 === 0) === (s.claim === 'even');
    case 'category':
      return s.cat === s.claimed;
    case 'shape':
      return SIDES[s.shape] === s.sides;
  }
}
