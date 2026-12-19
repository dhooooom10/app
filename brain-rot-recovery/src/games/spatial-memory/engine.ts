import { createRng } from '@/core/rng';

export interface Params {
  /** The board is grid × grid. */
  grid: number;
  /** Cells that light up together. */
  cells: number;
  rounds: number;
  flashMs: number;
  /** Pause before the cells light up (ms). */
  leadMs: number;
}

const lv = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const l = lv(level);
  return {
    grid: l <= 2 ? 3 : l <= 5 ? 4 : l <= 8 ? 5 : 6,
    cells: 3 + Math.round(((l - 1) * 6) / 9),
    rounds: short ? 4 : 6,
    flashMs: Math.round(1500 * timeScale),
    leadMs: Math.round(600 * timeScale),
  };
}

/** Lit cells per round (sorted indexes into the grid, row by row). */
export function makeRounds(p: Params, seed: number): number[][] {
  const rng = createRng(seed);
  const all = Array.from({ length: p.grid * p.grid }, (_, i) => i);
  return Array.from({ length: p.rounds }, () => rng.sample(all, p.cells).sort((a, b) => a - b));
}

/**
 * The player picks exactly as many cells as were lit (the round ends on the
 * last pick), so every wrong pick is also a missed cell: credit = hits / cells.
 */
export function scoreRound(target: readonly number[], picked: readonly number[]) {
  const set = new Set(target);
  const hits = picked.filter((i) => set.has(i)).length;
  return { hits, falseAlarms: picked.length - hits, credit: target.length ? hits / target.length : 0 };
}
