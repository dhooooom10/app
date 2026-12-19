import { createRng } from '@/core/rng';

export interface Params {
  trials: number;
  /** Digits in the first trial. */
  startSpan: number;
  minSpan: number;
  maxSpan: number;
  /** Each digit is visible this long (ms) … */
  onMs: number;
  /** … followed by a short blank (ms). */
  gapMs: number;
  /** Pause before the first digit (ms). */
  leadMs: number;
  /** From level 6, half of the trials ask for the digits in reverse order. */
  backwards: boolean;
}

const lv = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const l = lv(level);
  return {
    trials: short ? 6 : 8,
    startSpan: Math.min(3 + Math.floor((l - 1) * 0.7), 9),
    minSpan: 2,
    maxSpan: 12,
    onMs: Math.round(800 * timeScale),
    gapMs: Math.round(200 * timeScale),
    leadMs: Math.round(700 * timeScale),
    backwards: l >= 6,
  };
}

/** Which trials are backwards (true). Fixed per seed; the first trial is always forwards. */
export function directionPlan(p: Params, seed: number): boolean[] {
  const flags = Array<boolean>(p.trials).fill(false);
  if (!p.backwards) return flags;
  const rng = createRng(seed).fork(1);
  const idx = rng.sample(
    Array.from({ length: p.trials - 1 }, (_, i) => i + 1),
    Math.floor(p.trials / 2),
  );
  for (const i of idx) flags[i] = true;
  return flags;
}

/** The digits for one trial. The span depends on earlier answers, so it is generated per trial. */
export function makeDigits(seed: number, trial: number, span: number): number[] {
  const rng = createRng(seed).fork(1000 + trial * 31 + span);
  const out: number[] = [];
  for (let i = 0; i < span; i++) {
    let d = rng.int(0, 9);
    // no immediate repeats and no runs like 4-5-6, which are easy to chunk
    for (let guard = 0; guard < 20; guard++) {
      const prev = out[i - 1];
      const run = i >= 2 && d - prev === prev - out[i - 2] && Math.abs(d - prev) === 1;
      if (d !== prev && !run) break;
      d = rng.int(0, 9);
    }
    out.push(d);
  }
  return out;
}

export const expectedAnswer = (digits: number[], backwards: boolean) => (backwards ? digits.slice().reverse() : digits);

/** Fraction of positions typed correctly; extra digits count against the answer. */
export function creditFor(expected: number[], typed: string): number {
  const n = Math.max(expected.length, typed.length);
  if (n === 0) return 0;
  let ok = 0;
  for (let i = 0; i < expected.length; i++) if (typed[i] === String(expected[i])) ok++;
  return ok / n;
}

/** Span for the next trial: one longer after a correct answer, one shorter after a mistake. */
export const nextSpan = (p: Params, span: number, correct: boolean) =>
  correct ? Math.min(p.maxSpan, span + 1) : Math.max(p.minSpan, span - 1);

/** How long the digits of a trial take to show (ms). */
export const showDuration = (p: Params, span: number) => p.leadMs + span * (p.onMs + p.gapMs);
