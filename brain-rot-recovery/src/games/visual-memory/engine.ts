import { createRng, type Rng } from '@/core/rng';

import { ALL_ITEMS, distinctItems, itemKey, type Item } from '../kit/items';

export interface Params {
  /** Items to memorise per round. */
  items: number;
  rounds: number;
  studyMs: number;
  /** From level 5 the new items look like the studied ones (same shape or same colour). */
  similarLures: boolean;
}

export interface Cell {
  item: Item;
  seen: boolean;
}

export interface Round {
  studied: Item[];
  /** 2 × items, shuffled: the studied ones plus as many new ones. */
  grid: Cell[];
}

const lv = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const l = lv(level);
  const items = Math.min(8, 3 + Math.floor(((l - 1) * 5) / 9));
  return {
    items,
    rounds: short ? 3 : 4,
    studyMs: Math.round(Math.max(2500, items * 900) * timeScale),
    similarLures: l >= 5,
  };
}

function similarLures(rng: Rng, studied: Item[]): Item[] {
  const taken = new Set(studied.map(itemKey));
  const out: Item[] = [];
  for (const s of studied) {
    const options = ALL_ITEMS.filter((i) => !taken.has(itemKey(i)) && (i.shape === s.shape) !== (i.color === s.color));
    if (!options.length) continue;
    const lure = rng.pick(options);
    out.push(lure);
    taken.add(itemKey(lure));
  }
  // top up if a studied item had no look-alike left (does not happen with 8 colours × 10 shapes)
  if (out.length < studied.length) out.push(...distinctItems(rng, studied.length - out.length, [...studied, ...out]));
  return out;
}

export function makeRounds(p: Params, seed: number): Round[] {
  const rng = createRng(seed);
  return Array.from({ length: p.rounds }, (_, r) => {
    const rr = rng.fork(r);
    const studied = distinctItems(rr, p.items);
    const lures = p.similarLures ? similarLures(rr, studied) : distinctItems(rr, p.items, studied);
    const grid = rr.shuffle([...studied.map((item) => ({ item, seen: true })), ...lures.map((item) => ({ item, seen: false }))]);
    return { studied, grid };
  });
}

/** Hits minus false alarms, so tapping everything is not a strategy. */
export function scoreRound(round: Round, selected: ReadonlySet<number>) {
  let hits = 0;
  let falseAlarms = 0;
  for (const i of selected) {
    if (round.grid[i]?.seen) hits++;
    else falseAlarms++;
  }
  const k = round.studied.length;
  return { hits, falseAlarms, credit: Math.max(0, Math.min(1, (hits - falseAlarms) / k)) };
}
