import { createRng, type Rng } from '@/core/rng';

/** How the grid is built. */
export type Rule = 'mirrorLR' | 'mirrorBoth' | 'tile' | 'rot90' | 'diag' | 'antiDiag';
export type Grid = number[][];

export interface Params {
  items: number;
  rule: Rule;
  size: number;
  colors: number;
  block: number;
  /** Motif size for the `tile` rule. */
  tile: number;
}

export interface Item {
  rule: Rule;
  grid: Grid;
  /** Top-left corner of the removed block. */
  row: number;
  col: number;
  block: number;
  answer: Grid;
  /** Four k×k blocks; exactly one completes the grid. */
  options: Grid[];
}

export const toLevel = (level: number) => Math.min(10, Math.max(1, Math.round(level)));

export function paramsFor(level: number, short: boolean, _timeScale = 1): Params {
  const L = toLevel(level);
  const items = short ? 6 : 8;
  if (L <= 2) return { items, rule: 'mirrorLR', size: 4, colors: 2, block: 2, tile: 0 };
  if (L === 3) return { items, rule: 'mirrorBoth', size: 4, colors: 2, block: 2, tile: 0 };
  if (L === 4) return { items, rule: 'mirrorBoth', size: 6, colors: 3, block: 2, tile: 0 };
  if (L <= 6) return { items, rule: 'tile', size: 6, colors: 3, block: 2, tile: L === 5 ? 2 : 3 };
  if (L <= 8) return { items, rule: 'rot90', size: 6, colors: L === 7 ? 3 : 4, block: 2, tile: 0 };
  return { items, rule: 'diag', size: 6, colors: 4, block: 3, tile: 0 };
}

type Cell = [number, number];

/** Cells that must share a colour with (r, c) under the rule. */
export function orbit(rule: Rule, g: number, r: number, c: number, tile = 2): Cell[] {
  const m = g - 1;
  switch (rule) {
    case 'mirrorLR':
      return [
        [r, c],
        [r, m - c],
      ];
    case 'mirrorBoth':
      return [
        [r, c],
        [r, m - c],
        [m - r, c],
        [m - r, m - c],
      ];
    case 'rot90':
      return [
        [r, c],
        [c, m - r],
        [m - r, m - c],
        [m - c, r],
      ];
    case 'diag':
      return [
        [r, c],
        [c, r],
      ];
    case 'antiDiag':
      return [
        [r, c],
        [m - c, m - r],
      ];
    case 'tile': {
      const out: Cell[] = [];
      for (let i = r % tile; i < g; i += tile) for (let j = c % tile; j < g; j += tile) out.push([i, j]);
      return out;
    }
  }
}

function buildGrid(p: Params, rng: Rng): Grid {
  const g = p.size;
  const grid: Grid = Array.from({ length: g }, () => Array<number>(g).fill(-1));
  for (let r = 0; r < g; r++) {
    for (let c = 0; c < g; c++) {
      if (grid[r][c] !== -1) continue;
      const v = rng.int(0, p.colors - 1);
      for (const [i, j] of orbit(p.rule, g, r, c, p.tile)) grid[i][j] = v;
    }
  }
  return grid;
}

// ---------------------------------------------------------------------------
// Rule checks over a complete grid (used to make sure no wrong piece also works).

const every = (g: Grid, f: (r: number, c: number) => boolean) => g.every((row, r) => row.every((_, c) => f(r, c)));

export function satisfiesAnyRule(g: Grid): boolean {
  const n = g.length;
  const m = n - 1;
  const checks = [
    () => every(g, (r, c) => g[r][c] === g[r][m - c]), // left-right mirror
    () => every(g, (r, c) => g[r][c] === g[m - r][c]), // top-bottom mirror
    () => every(g, (r, c) => g[r][c] === g[m - r][m - c]), // half turn
    () => every(g, (r, c) => g[r][c] === g[c][m - r]), // quarter turn
    () => every(g, (r, c) => g[r][c] === g[c][r]), // main diagonal
    () => every(g, (r, c) => g[r][c] === g[m - c][m - r]), // other diagonal
    () => every(g, (r, c) => g[r][c] === g[r % 2][c % 2]), // repeating 2×2 motif
    () => every(g, (r, c) => g[r][c] === g[r % 3][c % 3]), // repeating 3×3 motif
  ];
  return checks.some((check) => check());
}

export function blockAt(g: Grid, row: number, col: number, k: number): Grid {
  return Array.from({ length: k }, (_, i) => g[row + i].slice(col, col + k));
}

export function withBlock(g: Grid, row: number, col: number, block: Grid): Grid {
  return g.map((line, r) => line.map((v, c) => (r >= row && r < row + block.length && c >= col && c < col + block.length ? block[r - row][c - col] : v)));
}

const key = (b: Grid) => b.map((r) => r.join('')).join('/');
const flipH = (b: Grid) => b.map((r) => [...r].reverse());
const flipV = (b: Grid) => [...b].reverse().map((r) => [...r]);
const rotate = (b: Grid) => b.map((_, i) => b.map((row) => row[i]).reverse());

/** Every removed cell must have a visible partner, otherwise the piece could not be worked out. */
function determined(p: Params, row: number, col: number): boolean {
  const k = p.block;
  const inside = (r: number, c: number) => r >= row && r < row + k && c >= col && c < col + k;
  for (let r = row; r < row + k; r++) {
    for (let c = col; c < col + k; c++) {
      if (!orbit(p.rule, p.size, r, c, p.tile).some(([i, j]) => !inside(i, j))) return false;
    }
  }
  return true;
}

function makeItem(params: Params, rng: Rng): Item | null {
  // Diagonal symmetry comes in two mirror images so the gap is not always in the same corner.
  const p: Params = params.rule === 'diag' && rng.chance(0.5) ? { ...params, rule: 'antiDiag' } : params;
  const grid = buildGrid(p, rng);
  const colorsUsed = new Set(grid.flat()).size;
  if (colorsUsed < Math.min(p.colors, 3)) return null;
  const k = p.block;
  const spots: Cell[] = [];
  for (let r = 0; r <= p.size - k; r++) for (let c = 0; c <= p.size - k; c++) if (determined(p, r, c)) spots.push([r, c]);
  // Prefer a piece with more than one colour in it.
  const varied = rng.shuffle(spots).filter(([r, c]) => new Set(blockAt(grid, r, c, k).flat()).size > 1);
  if (!varied.length) return null;
  const [row, col] = varied[0];
  const answer = blockAt(grid, row, col, k);

  const keys = new Set([key(answer)]);
  const wrong: Grid[] = [];
  const consider = (b: Grid) => {
    if (wrong.length >= 3 || keys.has(key(b))) return;
    if (satisfiesAnyRule(withBlock(grid, row, col, b))) return;
    keys.add(key(b));
    wrong.push(b);
  };
  // Typical mistakes first: a mirrored piece, a turned piece; then a piece with one cell off.
  consider(flipH(answer));
  consider(rotate(answer));
  const oneOff: Grid[] = [];
  const twoOff: Grid[] = [];
  for (let i = 0; i < k * k; i++) {
    for (let v = 0; v < p.colors; v++) {
      const r = Math.floor(i / k);
      const c = i % k;
      if (answer[r][c] === v) continue;
      const b = answer.map((line) => [...line]);
      b[r][c] = v;
      oneOff.push(b);
      const r2 = (r + 1) % k;
      const b2 = b.map((line) => [...line]);
      b2[r2][c] = (b2[r2][c] + 1) % p.colors;
      twoOff.push(b2);
    }
  }
  for (const b of rng.shuffle(oneOff)) consider(b);
  consider(flipV(answer));
  for (const b of rng.shuffle(twoOff)) consider(b);
  if (wrong.length < 3) return null;
  return { rule: p.rule, grid, row, col, block: k, answer, options: rng.shuffle([answer, ...wrong]) };
}

export function makeItems(p: Params, seed: number): Item[] {
  const rng = createRng(seed);
  return Array.from({ length: p.items }, (_, i) => {
    for (let attempt = 0; attempt < 100; attempt++) {
      const item = makeItem(p, rng.fork(i * 1000 + attempt));
      if (item) return item;
    }
    throw new Error('missing-piece: could not build an item');
  });
}

export const sameBlock = (a: Grid, b: Grid) => key(a) === key(b);
