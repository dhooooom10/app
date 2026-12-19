import { createRng } from '@/core/rng';

import { distinctItems, type Item } from '../kit/items';

/** Pairs on the table per level (1..10). */
const PAIRS = [3, 4, 5, 6, 6, 8, 8, 10, 10, 12];

export interface Params {
  pairs: number;
  /** Columns of the card grid (at most 4). */
  cols: number;
  /** Levels 1-2 show every card face-up first (ms), otherwise null. */
  previewMs: number | null;
  /** How long two non-matching cards stay visible (ms). */
  mismatchMs: number;
}

export interface Card {
  pair: number;
  item: Item;
}

export interface Board {
  /** Face-up cards that are not matched yet (0, 1 or 2 indexes). */
  open: number[];
  matched: boolean[];
  /** Turns of two flips. */
  moves: number;
  flips: number;
}

export type FlipResult = 'ignored' | 'first' | 'match' | 'miss';

const lv = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const l = lv(level);
  const pairs = short ? Math.min(PAIRS[l - 1], 6) : PAIRS[l - 1];
  return {
    pairs,
    cols: pairs * 2 <= 6 ? 3 : 4,
    previewMs: l <= 2 ? Math.round(2000 * timeScale) : null,
    mismatchMs: Math.round(700 * timeScale),
  };
}

export function makeDeck(p: Params, seed: number): Card[] {
  const rng = createRng(seed);
  const faces = distinctItems(rng, p.pairs);
  return rng.shuffle(faces.flatMap((item, pair) => [{ pair, item }, { pair, item }]));
}

export const newBoard = (cards: number): Board => ({ open: [], matched: Array(cards).fill(false), moves: 0, flips: 0 });

/** Pure flip rule. A third card can't be flipped while two are open (the UI waits for the mismatch delay). */
export function flip(deck: Card[], b: Board, i: number): { board: Board; result: FlipResult } {
  if (i < 0 || i >= deck.length || b.matched[i] || b.open.includes(i) || b.open.length >= 2) {
    return { board: b, result: 'ignored' };
  }
  const flips = b.flips + 1;
  if (b.open.length === 0) return { board: { ...b, open: [i], flips }, result: 'first' };
  const first = b.open[0];
  const moves = b.moves + 1;
  if (deck[first].pair === deck[i].pair) {
    const matched = b.matched.slice();
    matched[first] = true;
    matched[i] = true;
    return { board: { open: [], matched, moves, flips }, result: 'match' };
  }
  return { board: { ...b, open: [first, i], moves, flips }, result: 'miss' };
}

/** Closes the two open cards after a miss. */
export const closeOpen = (b: Board): Board => ({ ...b, open: [] });

export const pairsFound = (b: Board) => b.matched.filter(Boolean).length / 2;

/** Efficiency: finding P pairs in up to 1.6·P turns counts as perfect. */
export const accuracyFor = (pairs: number, moves: number) => (moves <= 0 ? 0 : Math.min(1, (pairs * 1.6) / moves));
