import { createRng, type Rng } from '@/core/rng';

/**
 * "No Rush" balance puzzles. Each item hides an integer weight per symbol and
 * shows k-1 balanced scales. Every scale introduces exactly one new symbol in
 * terms of symbols already known, so the answer can always be derived step by
 * step (and is unique). Nothing here is timed.
 */

export const SYMBOLS = [
  { kind: 'circle', color: 'red' },
  { kind: 'square', color: 'blue' },
  { kind: 'triangle', color: 'green' },
  { kind: 'diamond', color: 'orange' },
  { kind: 'star', color: 'purple' },
  { kind: 'hexagon', color: 'teal' },
  { kind: 'heart', color: 'pink' },
] as const;
export type SymbolDef = (typeof SYMBOLS)[number];
export type SymbolKind = SymbolDef['kind'];

export type Form = 'simple' | 'coef' | 'add' | 'sub';

export interface Group {
  /** Index into the item's `symbols`. */
  sym: number;
  n: number;
}

export interface Equation {
  left: Group[];
  right: Group[];
}

export interface Question {
  target: number;
  qty: number;
  /** The symbol the answer is counted in. */
  unit: number;
}

export interface Item {
  symbols: SymbolDef[];
  /** Hidden weights (weights[0] = 1). Only used for checking. */
  weights: number[];
  equations: Equation[];
  question: Question;
  answer: number;
  options: number[];
}

export interface Params {
  items: number;
  /** Number of symbol types. */
  k: number;
  forms: Form[];
  qtyMax: number;
  /** Chance of asking in a unit other than the base symbol. */
  altUnit: number;
}

export function paramsFor(level: number, short: boolean, _timeScale: number): Params {
  const L = Math.max(1, Math.min(10, Math.round(level)));
  const table: Record<number, Omit<Params, 'items'>> = {
    1: { k: 2, forms: ['simple'], qtyMax: 1, altUnit: 0 },
    2: { k: 2, forms: ['simple'], qtyMax: 2, altUnit: 0 },
    3: { k: 2, forms: ['simple', 'coef'], qtyMax: 2, altUnit: 0 },
    4: { k: 3, forms: ['simple'], qtyMax: 1, altUnit: 0 },
    5: { k: 3, forms: ['simple'], qtyMax: 2, altUnit: 0 },
    6: { k: 3, forms: ['simple', 'coef'], qtyMax: 2, altUnit: 0 },
    7: { k: 3, forms: ['coef', 'add', 'sub'], qtyMax: 3, altUnit: 0 },
    8: { k: 4, forms: ['simple', 'coef'], qtyMax: 2, altUnit: 0 },
    9: { k: 4, forms: ['simple', 'coef', 'add', 'sub'], qtyMax: 3, altUnit: 0.3 },
    10: { k: 4, forms: ['coef', 'add', 'sub'], qtyMax: 3, altUnit: 0.5 },
  };
  return { items: short ? 4 : 6, ...table[L] };
}

const MAX_WEIGHT = 40;

function defineSymbol(rng: Rng, i: number, form: Form, w: number[]): { weight: number; eq: Equation } | null {
  const j = i - 1; // chain on the previous symbol, so the target depends on every scale
  const wj = w[j];
  const fresh = (x: number) => x >= 2 && x <= MAX_WEIGHT && !w.includes(x);
  if (form === 'simple') {
    for (const m of rng.shuffle([2, 3, 4])) {
      if (fresh(m * wj)) return { weight: m * wj, eq: { left: [{ sym: i, n: 1 }], right: [{ sym: j, n: m }] } };
    }
    return null;
  }
  if (form === 'coef') {
    // c new = m old. Prefer m not a multiple of c (needs real reasoning: 2 ▲ = 3 ■);
    // fall back to multiples (2 ▲ = 6 ■), which still asks for a division.
    for (const allowMultiple of [false, true]) {
      for (const c of rng.shuffle([2, 3])) {
        for (const m of rng.shuffle([3, 4, 5, 6, 8, 9])) {
          if (m <= c || (m * wj) % c !== 0 || (m % c === 0) !== allowMultiple) continue;
          const x = (m * wj) / c;
          if (fresh(x)) return { weight: x, eq: { left: [{ sym: i, n: c }], right: [{ sym: j, n: m }] } };
        }
      }
    }
    return null;
  }
  if (i < 2) return null; // the mixed forms need two known symbols
  const others = rng.shuffle(Array.from({ length: i - 1 }, (_, b) => b)); // known symbols other than j
  for (const b of others) {
    for (const x of rng.shuffle([1, 2])) {
      for (const y of rng.shuffle([1, 2, 3])) {
        if (form === 'add') {
          // 1 new = y·b + x·j
          const v = y * w[b] + x * wj;
          if (fresh(v)) return { weight: v, eq: { left: [{ sym: i, n: 1 }], right: [{ sym: j, n: x }, { sym: b, n: y }] } };
        } else {
          // 1 new + x·b = y·j
          const v = y * wj - x * w[b];
          if (fresh(v)) return { weight: v, eq: { left: [{ sym: i, n: 1 }, { sym: b, n: x }], right: [{ sym: j, n: y }] } };
        }
      }
    }
  }
  return null;
}

export function makeItem(p: Params, rng: Rng): Item {
  const symbols = rng.sample(SYMBOLS, p.k);
  const weights = [1];
  const equations: Equation[] = [];
  for (let i = 1; i < p.k; i++) {
    let def: ReturnType<typeof defineSymbol> = null;
    for (const form of rng.shuffle(p.forms)) {
      def = defineSymbol(rng, i, form, weights);
      if (def) break;
    }
    def ??= defineSymbol(rng, i, 'simple', weights) ?? {
      // Unreachable with MAX_WEIGHT 40 and k ≤ 4, kept as a safe fallback.
      weight: weights[i - 1] * 2,
      eq: { left: [{ sym: i, n: 1 }], right: [{ sym: i - 1, n: 2 }] },
    };
    weights.push(def.weight);
    // Randomly mirror the scale so the new symbol is not always on the left.
    equations.push(rng.chance(0.5) ? def.eq : { left: def.eq.right, right: def.eq.left });
  }
  const target = p.k - 1;
  const qty = rng.int(1, p.qtyMax);
  let unit = 0;
  if (p.k > 2 && rng.chance(p.altUnit) && (qty * weights[target]) % weights[1] === 0) unit = 1;
  const answer = (qty * weights[target]) / weights[unit];
  return { symbols, weights, equations, question: { target, qty, unit }, answer, options: makeOptions(rng, answer, qty, weights, target, unit) };
}

function makeOptions(rng: Rng, answer: number, qty: number, w: number[], target: number, unit: number): number[] {
  // Plausible slips first: forgetting the quantity, stopping one scale early, off by one or two.
  const slips = rng.shuffle([
    w[target] / w[unit],
    target > 1 ? (qty * w[target - 1]) / w[unit] : NaN,
    qty * w[target],
    answer + qty,
  ]);
  const near = rng.shuffle([answer + 1, answer - 1, answer + 2, answer - 2, answer + 3]);
  const out = new Set<number>();
  for (const v of [...slips.slice(0, 2), ...near, ...slips.slice(2)]) {
    if (out.size >= 3) break;
    if (Number.isInteger(v) && v > 0 && v !== answer) out.add(v);
  }
  return rng.shuffle([answer, ...out]);
}

export function makeItems(p: Params, seed: number): Item[] {
  const rng = createRng(seed);
  return Array.from({ length: p.items }, (_, i) => makeItem(p, rng.fork(i)));
}

/**
 * Solves the scales the way a player would: one scale at a time, each with a
 * single unknown symbol. Returns null if a scale has no or several unknowns.
 */
export function solve(equations: Equation[], k: number): number[] | null {
  const known: (number | undefined)[] = Array(k).fill(undefined);
  known[0] = 1;
  for (const eq of equations) {
    const sides = [eq.left, eq.right];
    const unknown = new Set(sides.flat().filter((g) => known[g.sym] === undefined).map((g) => g.sym));
    if (unknown.size !== 1) return null;
    const [u] = unknown;
    const sum = (side: Group[]) => side.reduce((s, g) => s + (g.sym === u ? 0 : g.n * known[g.sym]!), 0);
    const coef = (side: Group[]) => side.reduce((s, g) => s + (g.sym === u ? g.n : 0), 0);
    const c = coef(eq.left) - coef(eq.right);
    if (c === 0) return null;
    known[u] = (sum(eq.right) - sum(eq.left)) / c;
  }
  return known.every((v) => v !== undefined) ? (known as number[]) : null;
}
