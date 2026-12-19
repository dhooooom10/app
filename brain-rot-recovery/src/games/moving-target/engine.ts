import { createRng } from '@/core/rng';

export interface Point {
  /** 0..1 across the arena. */
  x: number;
  /** 0..1 down the arena. */
  y: number;
}

export interface Params {
  rounds: number;
  balls: number;
  targets: number;
  /** Duration of one movement segment (ms). */
  segMs: number;
  segments: number;
  /** How long the targets are highlighted before they start moving (ms). */
  highlightMs: number;
}

export interface Round {
  targets: number[];
  /** path[k][b] = position of ball b at waypoint k (k = 0 is the start). */
  path: Point[][];
}

const lvl = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number, reduceMotion = false): Params {
  const L = lvl(level);
  const baseSeg = Math.round(1400 - ((L - 1) * 700) / 9);
  return {
    rounds: short ? 3 : 5,
    balls: 5 + Math.floor(L / 2),
    targets: L <= 2 ? 1 : L <= 4 ? 2 : L <= 7 ? 3 : 4,
    segMs: Math.round(baseSeg * timeScale * (reduceMotion ? 1.6 : 1)),
    segments: Math.max(4, Math.min(9, Math.round(6500 / baseSeg))),
    highlightMs: Math.round(2000 * timeScale),
  };
}

/** Jittered grid: positions at one waypoint never overlap. */
const COLS = 3;
const ROWS = 4;
const JITTER = 0.15;

function layout(rng: ReturnType<typeof createRng>, n: number): Point[] {
  const cells = rng.sample(
    Array.from({ length: COLS * ROWS }, (_, i) => i),
    n,
  );
  return cells.map((cell) => {
    const col = cell % COLS;
    const row = Math.floor(cell / COLS);
    return {
      x: (col + 0.5 + (rng.next() * 2 - 1) * JITTER) / COLS,
      y: (row + 0.5 + (rng.next() * 2 - 1) * JITTER) / ROWS,
    };
  });
}

export function makeRounds(p: Params, seed: number): Round[] {
  const rng = createRng(seed);
  return Array.from({ length: p.rounds }, () => {
    const targets = rng
      .sample(
        Array.from({ length: p.balls }, (_, i) => i),
        p.targets,
      )
      .sort((a, b) => a - b);
    const path = Array.from({ length: p.segments + 1 }, () => layout(rng, p.balls));
    return { targets, path };
  });
}

export const movementMs = (p: Params) => p.segMs * p.segments;

/** Minimum distance between any two balls at a waypoint, in arena units. */
export function minGap(points: Point[], width: number, height: number) {
  let best = Infinity;
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++)
      best = Math.min(best, Math.hypot((points[i].x - points[j].x) * width, (points[i].y - points[j].y) * height));
  return best;
}
