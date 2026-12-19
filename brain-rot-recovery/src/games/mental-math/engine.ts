import { createRng, type Rng } from '@/core/rng';

/**
 * A problem is either a plain expression (shown left-to-right in both
 * languages) or a percentage, whose wording is translated ("25% of 80").
 */
export type Problem =
  | { kind: 'expr'; text: string; answer: number }
  | { kind: 'percent'; pct: number; of: number; answer: number };

export interface Params {
  trials: number;
  level: number;
  /** How long the right answer stays visible after a mistake (ms). */
  revealMs: number;
}

const lv = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  return { trials: short ? 8 : 10, level: lv(level), revealMs: Math.round(1500 * timeScale) };
}

const expr = (text: string, answer: number): Problem => ({ kind: 'expr', text, answer });

function addSub(rng: Rng, a: number, b: number): Problem {
  if (rng.chance(0.5)) return expr(`${a} + ${b}`, a + b);
  const [x, y] = a >= b ? [a, b] : [b, a];
  return expr(`${x} − ${y}`, x - y);
}

/** One problem for a level. Every answer is a non-negative whole number. */
export function makeProblem(level: number, rng: Rng): Problem {
  switch (lv(level)) {
    case 1: {
      const a = rng.int(1, 9);
      const b = rng.int(1, 9);
      return expr(`${a} + ${b}`, a + b);
    }
    case 2: {
      if (rng.chance(0.5)) {
        const a = rng.int(2, 18);
        const b = rng.int(1, 20 - a);
        return expr(`${a} + ${b}`, a + b);
      }
      const a = rng.int(6, 20);
      const b = rng.int(1, a - 1);
      return expr(`${a} − ${b}`, a - b);
    }
    case 3:
      return addSub(rng, rng.int(12, 99), rng.int(3, 9));
    case 4:
      return addSub(rng, rng.int(14, 99), rng.int(11, 89));
    case 5: {
      const a = rng.int(2, 5);
      const b = rng.int(2, 10);
      return rng.chance(0.5) ? expr(`${a} × ${b}`, a * b) : expr(`${b} × ${a}`, a * b);
    }
    case 6: {
      const a = rng.int(3, 10);
      const b = rng.int(3, 10);
      return rng.chance(0.5) ? expr(`${a} × ${b}`, a * b) : expr(`${a * b} ÷ ${a}`, b);
    }
    case 7: {
      // two steps; multiplication first
      const a = rng.int(2, 20);
      const b = rng.int(2, 9);
      const c = rng.int(2, 9);
      if (rng.chance(0.5)) return expr(`${a} + ${b} × ${c}`, a + b * c);
      const d = rng.int(1, Math.min(20, b * c));
      return expr(`${b} × ${c} − ${d}`, b * c - d);
    }
    case 8: {
      const a = rng.int(12, 99);
      const b = rng.int(3, 9);
      return expr(`${a} × ${b}`, a * b);
    }
    case 9: {
      const pct = rng.pick([10, 20, 25, 50]);
      const step = { 10: 10, 20: 5, 25: 4, 50: 2 }[pct]!;
      const of = step * rng.int(Math.ceil(20 / step), Math.floor(400 / step));
      return { kind: 'percent', pct, of, answer: (of * pct) / 100 };
    }
    default: {
      const r = rng.next();
      if (r < 0.34) {
        const n = rng.int(11, 19);
        return expr(`${n}²`, n * n);
      }
      if (r < 0.67) {
        const a = rng.int(2, 9);
        const b = rng.int(2, 9);
        const c = rng.int(2, 9);
        const d = rng.int(2, 9);
        return expr(`${a} × ${b} + ${c} × ${d}`, a * b + c * d);
      }
      const a = rng.int(3, 15);
      const b = rng.int(2, 9);
      const c = rng.int(3, 9);
      const d = rng.int(1, 20);
      return expr(`(${a} + ${b}) × ${c} − ${d}`, (a + b) * c - d);
    }
  }
}

export function makeProblems(p: Params, seed: number): Problem[] {
  const rng = createRng(seed);
  const out: Problem[] = [];
  for (let i = 0; i < p.trials; i++) {
    let prob = makeProblem(p.level, rng);
    // avoid showing the same problem twice in a row
    if (out.length && JSON.stringify(out[out.length - 1]) === JSON.stringify(prob)) prob = makeProblem(p.level, rng);
    out.push(prob);
  }
  return out;
}
