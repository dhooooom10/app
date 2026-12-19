import { createRng, type Rng } from '@/core/rng';

export const CONTEXTS = ['shops', 'teams', 'classes', 'cafes'] as const;
export type Context = (typeof CONTEXTS)[number];
/** Plausible value range per context. */
const RANGE: Record<Context, [number, number]> = { shops: [8, 60], teams: [2, 30], classes: [5, 40], cafes: [20, 90] };

export type QKind = 'maxIn' | 'minIn' | 'bestCol' | 'increase' | 'maxTotal' | 'colTotal' | 'totalOf' | 'avgOf' | 'pct' | 'ratio' | 'statement';
/** Statement kinds. `unknown` and `future` talk about things the table cannot show. */
export type SKind = 'more' | 'less' | 'bestAt' | 'rising' | 'totalMore' | 'and' | 'half' | 'pctClaim' | 'unknown' | 'future';
export type Verdict = 'true' | 'false' | 'cant';

export interface Question {
  kind: QKind;
  /** Entity / second entity / column / second column (−1 when unused). */
  e: number;
  e2: number;
  col: number;
  col2: number;
  /** pct: a fall instead of a rise. */
  down?: boolean;
  statement?: SKind;
  /** pctClaim: the claimed percentage. */
  value?: number;
  /** unknown: which context template. */
  unknownIdx?: 0 | 1;
}

export type Option =
  | { t: 'entity'; v: number }
  | { t: 'col'; v: number }
  | { t: 'num'; v: number; unit: '' | '%' | '×' }
  | { t: 'verdict'; v: Verdict };

export interface Item {
  context: Context;
  /** table[entity][column] */
  table: number[][];
  question: Question;
  options: Option[];
  answer: number;
}

export interface Params {
  items: number;
  cols: number;
  kinds: QKind[];
  statements: SKind[];
}

export const toLevel = (level: number) => Math.min(10, Math.max(1, Math.round(level)));

export function paramsFor(level: number, short: boolean, _timeScale = 1): Params {
  const L = toLevel(level);
  return {
    items: short ? 4 : 6,
    cols: L <= 3 ? 3 : 4,
    kinds:
      L <= 2
        ? ['maxIn', 'minIn', 'bestCol']
        : L <= 4
          ? ['increase', 'increase', 'maxIn', 'minIn']
          : L <= 6
            ? ['statement']
            : L <= 8
              ? ['maxTotal', 'colTotal', 'totalOf', 'avgOf', 'statement']
              : ['pct', 'ratio', 'statement', 'statement'],
    statements: L <= 6 ? ['more', 'less', 'bestAt', 'rising'] : L <= 8 ? ['totalMore', 'totalMore', 'more', 'rising'] : ['and', 'half', 'pctClaim', 'totalMore'],
  };
}

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const between = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

/** Index of the strictly largest value, or null on a tie. */
export function argmaxUnique(values: number[]): number | null {
  const max = Math.max(...values);
  const at = values.filter((v) => v === max).length === 1 ? values.indexOf(max) : null;
  return at;
}

const totals = (t: number[][]) => t.map(sum);
const colTotals = (t: number[][]) => t[0].map((_, c) => sum(t.map((row) => row[c])));

/** What the table says about a statement. */
export function verdictOf(t: number[][], q: Question): Verdict | null {
  const { e, e2, col, col2 } = q;
  const tot = totals(t);
  switch (q.statement) {
    case 'unknown':
    case 'future':
      return 'cant';
    case 'more':
      return t[e][col] === t[e2][col] ? null : t[e][col] > t[e2][col] ? 'true' : 'false';
    case 'less':
      return t[e][col] === t[e2][col] ? null : t[e][col] < t[e2][col] ? 'true' : 'false';
    case 'bestAt': {
      const best = argmaxUnique(t[e]);
      return best === null ? null : best === col ? 'true' : 'false';
    }
    case 'rising':
      return t[e].every((v, i) => i === 0 || v > t[e][i - 1]) ? 'true' : 'false';
    case 'totalMore':
      return tot[e] === tot[e2] ? null : tot[e] > tot[e2] ? 'true' : 'false';
    case 'and':
      if (tot[e] === tot[e2] || t[e][col] === t[e2][col]) return null;
      return tot[e] > tot[e2] && t[e][col] > t[e2][col] ? 'true' : 'false';
    case 'half':
      return t[e][col] * 2 === t[e2][col] ? 'true' : 'false';
    case 'pctClaim':
      return (t[e][col2] - t[e][col]) * 100 === (q.value ?? 0) * t[e][col] ? 'true' : 'false';
    default:
      return null;
  }
}

/** The correct option for a question, computed from the table alone (null when ambiguous). */
export function solve(t: number[][], q: Question): Option | null {
  const { e, e2, col, col2 } = q;
  const cols = t[0].length;
  const entity = (i: number | null): Option | null => (i === null ? null : { t: 'entity', v: i });
  switch (q.kind) {
    case 'maxIn':
      return entity(argmaxUnique(t.map((r) => r[col])));
    case 'minIn':
      return entity(argmaxUnique(t.map((r) => -r[col])));
    case 'bestCol': {
      const c = argmaxUnique(t[e]);
      return c === null ? null : { t: 'col', v: c };
    }
    case 'increase': {
      const inc = t.map((r) => r[col2] - r[col]);
      return Math.max(...inc) > 0 ? entity(argmaxUnique(inc)) : null;
    }
    case 'maxTotal':
      return entity(argmaxUnique(totals(t)));
    case 'colTotal': {
      const c = argmaxUnique(colTotals(t));
      return c === null ? null : { t: 'col', v: c };
    }
    case 'totalOf':
      return { t: 'num', v: sum(t[e]), unit: '' };
    case 'avgOf': {
      const avg = sum(t[e]) / cols;
      return Number.isInteger(avg) ? { t: 'num', v: avg, unit: '' } : null;
    }
    case 'pct': {
      const change = ((t[e][col2] - t[e][col]) * 100) / t[e][col];
      if (!Number.isInteger(change) || change === 0 || change < 0 !== !!q.down) return null;
      return { t: 'num', v: Math.abs(change), unit: '%' };
    }
    case 'ratio': {
      const k = t[e][col] / t[e2][col];
      return Number.isInteger(k) && k >= 2 ? { t: 'num', v: k, unit: '×' } : null;
    }
    case 'statement': {
      const v = verdictOf(t, q);
      return v ? { t: 'verdict', v } : null;
    }
  }
}

export const sameOption = (a: Option, b: Option) => a.t === b.t && a.v === b.v;

function makeTable(rng: Rng, ctx: Context, cols: number): number[][] | null {
  const [lo, hi] = RANGE[ctx];
  const t = [0, 1, 2].map(() => rng.sample(between(lo, hi), cols));
  // No ties inside a column, so "which is highest" questions have one answer.
  for (let c = 0; c < cols; c++) if (new Set(t.map((r) => r[c])).size < 3) return null;
  return t;
}

/** Three wrong numbers from typical slips, then nearby values. */
function numberOptions(answer: number, unit: '' | '%' | '×', plausible: number[], near: number[], rng: Rng): Option[] {
  const picked: number[] = [];
  const ok = (x: number) => Number.isInteger(x) && x > 0 && x !== answer && !picked.includes(x) && (unit !== '×' || x >= 2);
  for (const x of rng.shuffle(plausible)) if (picked.length < 2 && ok(x)) picked.push(x);
  for (const x of [...rng.shuffle(near), ...between(1, 60).map((d) => answer + d)]) if (picked.length < 3 && ok(x)) picked.push(x);
  return [answer, ...picked].sort((a, b) => a - b).map((v) => ({ t: 'num', v, unit }));
}

const PCTS = [10, 25, 50, 75, 100];

function tryMake(p: Params, ctx: Context, rng: Rng): Item | null {
  const cols = p.cols;
  const t = makeTable(rng, ctx, cols);
  if (!t) return null;
  const [lo, hi] = RANGE[ctx];
  const kind = rng.pick(p.kinds);
  const e = rng.int(0, 2);
  const e2 = rng.pick([0, 1, 2].filter((x) => x !== e));
  const q: Question = { kind, e, e2, col: rng.int(0, cols - 1), col2: -1 };
  const entityOptions: Option[] = [0, 1, 2].map((v) => ({ t: 'entity', v }));
  const colOptions: Option[] = between(0, cols - 1).map((v) => ({ t: 'col', v }));
  let options: Option[] = [];

  /** Sets a rise or fall of exactly `pct` % for entity `who` between two neighbouring columns. */
  const setChange = (who: number, down: boolean): number => {
    q.col = rng.int(0, cols - 2);
    q.col2 = q.col + 1;
    const bases = [20, 40, 60, 80].filter((b) => b <= Math.max(hi, 20));
    const base = rng.pick(bases);
    const pct = rng.pick(down ? PCTS.slice(0, 4) : PCTS);
    t[who][q.col] = base;
    t[who][q.col2] = base + ((down ? -1 : 1) * base * pct) / 100;
    return pct;
  };

  switch (kind) {
    case 'maxIn':
    case 'minIn':
    case 'maxTotal':
      options = entityOptions;
      break;
    case 'increase':
      q.col = rng.int(0, cols - 2);
      q.col2 = q.col + 1;
      options = entityOptions;
      break;
    case 'bestCol':
    case 'colTotal':
      options = colOptions;
      break;
    case 'totalOf': {
      const answer = sum(t[e]);
      const others = totals(t).filter((_, i) => i !== e);
      options = numberOptions(answer, '', [...others, answer - t[e][cols - 1], answer + t[e][0]], [answer + 10, answer - 10, answer + 1, answer - 1], rng);
      break;
    }
    case 'avgOf': {
      const rem = sum(t[e]) % cols;
      if (rem) t[e][cols - 1] += cols - rem;
      const avg = sum(t[e]) / cols;
      const otherAvgs = t.filter((_, i) => i !== e).map((r) => sum(r) / cols);
      options = numberOptions(avg, '', [...otherAvgs, sum(t[e]) / (cols - 1), avg + 5, avg - 5], [avg + 2, avg - 2, avg + 1, avg - 1], rng);
      break;
    }
    case 'pct': {
      q.down = rng.chance(0.4);
      const pct = setChange(e, q.down);
      const base = t[e][q.col];
      const diff = Math.abs(t[e][q.col2] - base);
      // Classic slips: the raw difference, or the change relative to the new value.
      const relNew = (diff * 100) / t[e][q.col2];
      options = numberOptions(pct, '%', [diff, relNew], PCTS.filter((x) => x !== pct), rng);
      break;
    }
    case 'ratio': {
      const k = rng.pick([2, 3, 4]);
      const v = rng.int(Math.max(lo, 2), Math.max(Math.max(lo, 2), Math.floor(hi / k)));
      t[e2][q.col] = v;
      t[e][q.col] = v * k;
      options = numberOptions(k, '×', [k + 1, k - 1], [k + 2, 5, 6], rng);
      break;
    }
    case 'statement': {
      const target = rng.pick<Verdict>(['true', 'false', 'cant']);
      options = (['true', 'false', 'cant'] as const).map((v) => ({ t: 'verdict', v }));
      if (target === 'cant') {
        q.statement = rng.chance(0.65) ? 'unknown' : 'future';
        q.unknownIdx = rng.pick([0, 1] as const);
        break;
      }
      const sk = rng.pick(p.statements);
      q.statement = sk;
      const want = target === 'true';
      const swap = () => {
        [q.e, q.e2] = [q.e2, q.e];
      };
      const tot = totals(t);
      switch (sk) {
        case 'more':
        case 'less':
        case 'totalMore':
          if (sk === 'totalMore' && tot[q.e] === tot[q.e2]) return null;
          if ((verdictOf(t, q) === 'true') !== want) swap();
          break;
        case 'bestAt': {
          const best = argmaxUnique(t[q.e]);
          if (best === null) return null;
          q.col = want ? best : rng.pick(between(0, cols - 1).filter((c) => c !== best));
          break;
        }
        case 'rising': {
          const row = [...t[q.e]].sort((a, b) => a - b);
          if (!want) {
            const i = rng.int(0, cols - 2);
            [row[i], row[i + 1]] = [row[i + 1], row[i]];
          }
          t[q.e] = row;
          break;
        }
        case 'and': {
          if (tot[q.e] === tot[q.e2]) return null;
          if (tot[q.e] < tot[q.e2]) swap(); // q.e now has the bigger total
          const ahead = between(0, cols - 1).filter((c) => t[q.e][c] > t[q.e2][c]);
          const behind = between(0, cols - 1).filter((c) => t[q.e][c] < t[q.e2][c]);
          if (want) q.col = rng.pick(ahead);
          else if (behind.length && rng.chance(0.6)) q.col = rng.pick(behind);
          else {
            q.col = rng.pick(ahead);
            swap(); // first half becomes false
          }
          break;
        }
        case 'half': {
          const x = rng.int(Math.max(lo, 2), Math.floor(hi / 2));
          t[q.e][q.col] = x;
          t[q.e2][q.col] = want ? 2 * x : 2 * x + rng.pick([-2, -1, 1, 2, 3]);
          break;
        }
        case 'pctClaim': {
          const pct = setChange(q.e, false);
          const diff = t[q.e][q.col2] - t[q.e][q.col];
          q.value = want ? pct : diff !== pct ? diff : rng.pick(PCTS.filter((x) => x !== pct));
          break;
        }
        default:
          return null;
      }
      break;
    }
  }

  const correct = solve(t, q);
  if (!correct) return null;
  const answer = options.findIndex((o) => sameOption(o, correct));
  if (answer < 0) return null;
  return { context: ctx, table: t, question: q, options, answer };
}

export function makeItems(p: Params, seed: number): Item[] {
  const rng = createRng(seed);
  const offset = rng.int(0, CONTEXTS.length - 1);
  return Array.from({ length: p.items }, (_, i) => {
    const ctx = CONTEXTS[(offset + i) % CONTEXTS.length];
    for (let attempt = 0; attempt < 200; attempt++) {
      const item = tryMake(p, ctx, rng.fork(i * 1000 + attempt));
      if (item) return item;
    }
    throw new Error('critical-thinking: could not build an item');
  });
}
