import { createRng, type Rng } from '@/core/rng';

/**
 * Mini Sudoku with a guaranteed unique solution.
 * 4×4 (2×2 boxes) for levels 1-5, 6×6 (boxes of 2 rows × 3 columns) for 6-10.
 * Cells are numbered row-major; 0 means empty.
 */

export interface Params {
  size: 4 | 6;
  boxRows: number;
  boxCols: number;
  givens: number;
}

/** Grid geometry (shared by params and puzzles). */
export interface Geometry {
  size: number;
  boxRows: number;
  boxCols: number;
}

export interface Puzzle {
  size: number;
  boxRows: number;
  boxCols: number;
  /** Row-major, 0 = empty. */
  cells: number[];
  solution: number[];
}

export function paramsFor(level: number, short: boolean, _timeScale: number): Params {
  const L = Math.max(1, Math.min(10, Math.round(level)));
  // Fewer givens = harder. The short variant keeps a couple more clues.
  const extra = short ? 2 : 0;
  if (L <= 5) return { size: 4, boxRows: 2, boxCols: 2, givens: Math.min(14, 10 - (L - 1) + extra) };
  return { size: 6, boxRows: 2, boxCols: 3, givens: Math.min(32, 22 - 2 * (L - 6) + extra) };
}

/** A valid full grid: base pattern, then digit / row / column / band / stack shuffles. */
export function makeSolution(p: Geometry, rng: Rng): number[] {
  const { size: n, boxRows: br, boxCols: bc } = p;
  const pattern = (r: number, c: number) => (bc * (r % br) + Math.floor(r / br) + c) % n;
  const digits = rng.shuffle(Array.from({ length: n }, (_, i) => i + 1));
  const bands = rng.shuffle(Array.from({ length: n / br }, (_, i) => i));
  const stacks = rng.shuffle(Array.from({ length: n / bc }, (_, i) => i));
  const rows = bands.flatMap((b) => rng.shuffle(Array.from({ length: br }, (_, i) => b * br + i)));
  const cols = stacks.flatMap((s) => rng.shuffle(Array.from({ length: bc }, (_, i) => s * bc + i)));
  const grid: number[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) grid.push(digits[pattern(rows[r], cols[c])]);
  return grid;
}

/** Cells that share a row, column or box with `i` (excluding `i`). */
export function peersOf(i: number, p: Geometry): number[] {
  const { size: n, boxRows: br, boxCols: bc } = p;
  const r = Math.floor(i / n);
  const c = i % n;
  const out = new Set<number>();
  for (let k = 0; k < n; k++) {
    out.add(r * n + k);
    out.add(k * n + c);
  }
  const r0 = Math.floor(r / br) * br;
  const c0 = Math.floor(c / bc) * bc;
  for (let dr = 0; dr < br; dr++) for (let dc = 0; dc < bc; dc++) out.add((r0 + dr) * n + (c0 + dc));
  out.delete(i);
  return [...out];
}

export function isValidSolution(grid: number[], p: Geometry): boolean {
  if (grid.length !== p.size * p.size) return false;
  return grid.every((v, i) => v >= 1 && v <= p.size && peersOf(i, p).every((j) => grid[j] !== v));
}

/** Counts solutions up to `limit` (backtracking, most-constrained cell first). */
export function countSolutions(cells: number[], p: Geometry, limit = 2): number {
  const n = p.size;
  const grid = cells.slice();
  const peers = grid.map((_, i) => peersOf(i, p));
  let count = 0;
  const search = (): void => {
    if (count >= limit) return;
    let best = -1;
    let bestCands: number[] = [];
    for (let i = 0; i < grid.length; i++) {
      if (grid[i]) continue;
      const used = new Set(peers[i].map((j) => grid[j]));
      const cands: number[] = [];
      for (let v = 1; v <= n; v++) if (!used.has(v)) cands.push(v);
      if (cands.length === 0) return; // dead end
      if (best === -1 || cands.length < bestCands.length) {
        best = i;
        bestCands = cands;
        if (cands.length === 1) break;
      }
    }
    if (best === -1) {
      count++;
      return;
    }
    for (const v of bestCands) {
      grid[best] = v;
      search();
      grid[best] = 0;
      if (count >= limit) return;
    }
  };
  search();
  return count;
}

/** Removes clues while the solution stays unique; keeps the best of a few attempts. */
export function makePuzzle(p: Params, seed: number): Puzzle {
  const rng = createRng(seed);
  const solution = makeSolution(p, rng);
  let best: number[] | null = null;
  for (let attempt = 0; attempt < 12; attempt++) {
    const r = rng.fork(attempt);
    const cells = solution.slice();
    let filled = cells.length;
    for (const i of r.shuffle(cells.map((_, k) => k))) {
      if (filled <= p.givens) break;
      const keep = cells[i];
      cells[i] = 0;
      if (countSolutions(cells, p) === 1) filled--;
      else cells[i] = keep;
    }
    if (!best || filled < best.filter(Boolean).length) best = cells;
    if (filled <= p.givens) break;
  }
  return { size: p.size, boxRows: p.boxRows, boxCols: p.boxCols, cells: best!, solution };
}

export interface PlayScore {
  correct: number;
  total: number;
  accuracy: number;
}

/**
 * total = cells to fill; correct = those never flagged wrong by a check;
 * accuracy = 1 − 0.15 per flagged mistake (0 when the player asked for the solution).
 */
export function scorePlay(total: number, flagged: number, mistakes: number, gaveUp: boolean): PlayScore {
  if (gaveUp) return { correct: 0, total, accuracy: 0 };
  return { correct: Math.max(0, total - flagged), total, accuracy: Math.max(0, 1 - 0.15 * mistakes) };
}
