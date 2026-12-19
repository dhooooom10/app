import { createRng, type Rng } from '@/core/rng';

import { ALL_ITEMS, distinctItems, sameItem, type Item } from '../kit/items';

export interface Params {
  /** Length of the stream (ms). A calm, fixed session length: not scaled by timeScale. */
  durationMs: number;
  /** Time between two shapes (ms), scaled by timeScale. */
  minGapMs: number;
  maxGapMs: number;
  /** Share of the gap a shape stays visible; the rest is blank so repeats are countable. */
  visibleRatio: number;
  targetRate: number;
  /** Chance that a non-target shares the target's shape or colour (harder to tell apart). */
  nearRate: number;
  /** Quiet moment before the first shape (ms). */
  leadMs: number;
}

export interface StreamItem {
  item: Item;
  isTarget: boolean;
  /** ms from the start of the stream */
  at: number;
  visibleMs: number;
}

export interface Stream {
  target: Item;
  items: StreamItem[];
  /** How many targets were shown. */
  actual: number;
}

const lv = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const l = lv(level);
  const fast = l >= 7;
  return {
    durationMs: (short ? 45 : 60 + (l - 1) * 10) * 1000,
    minGapMs: Math.round((fast ? 1200 : 1600) * timeScale),
    maxGapMs: Math.round((fast ? 1900 : 2400) * timeScale),
    visibleRatio: 0.7,
    targetRate: 0.25,
    nearRate: Math.min(0.85, 0.15 + (l - 1) * 0.075),
    leadMs: 1000,
  };
}

function distractor(rng: Rng, target: Item, near: boolean): Item {
  const options = ALL_ITEMS.filter((i) => {
    if (sameItem(i, target)) return false;
    const shares = i.shape === target.shape || i.color === target.color;
    return near ? shares : !shares;
  });
  return rng.pick(options);
}

export function makeStream(p: Params, seed: number): Stream {
  const rng = createRng(seed);
  const [target] = distinctItems(rng, 1);
  const items: StreamItem[] = [];
  let at = p.leadMs;
  for (;;) {
    const gap = rng.int(p.minGapMs, p.maxGapMs);
    const visibleMs = Math.round(gap * p.visibleRatio);
    if (at + visibleMs > p.durationMs) break;
    const isTarget = rng.chance(p.targetRate);
    items.push({ item: isTarget ? target : distractor(rng, target, rng.chance(p.nearRate)), isTarget, at, visibleMs });
    at += gap;
  }
  // at least three targets, so a single slip doesn't decide the whole score
  let actual = items.filter((i) => i.isTarget).length;
  while (actual < 3 && actual < items.length) {
    const i = rng.int(0, items.length - 1);
    if (!items[i].isTarget) {
      items[i] = { ...items[i], item: target, isTarget: true };
      actual++;
    }
  }
  return { target, items, actual };
}

/** 1 for an exact count, then less the further the count is off. */
export const accuracyFor = (answer: number, actual: number) => Math.max(0, 1 - Math.abs(answer - actual) / Math.max(actual, 1));
