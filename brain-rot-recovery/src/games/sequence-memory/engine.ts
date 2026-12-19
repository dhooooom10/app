import { createRng } from '@/core/rng';

import type { ItemColor, ItemShape } from '../kit/items';

/** Every pad has its own colour AND shape, so colour-blind players can follow too. */
export const PADS: readonly { shape: ItemShape; color: ItemColor | 'ink' }[] = [
  { shape: 'circle', color: 'red' },
  { shape: 'square', color: 'blue' },
  { shape: 'triangle', color: 'green' },
  { shape: 'star', color: 'orange' },
  { shape: 'diamond', color: 'purple' },
  { shape: 'hexagon', color: 'teal' },
  { shape: 'heart', color: 'pink' },
  { shape: 'moon', color: 'gray' },
  { shape: 'pentagon', color: 'ink' },
];

export interface Params {
  pads: number;
  cols: number;
  rounds: number;
  startLength: number;
  maxLength: number;
  /** Each step lights up this long (ms) … */
  onMs: number;
  /** … then stays dark this long (ms). */
  offMs: number;
  /** Pause before the playback starts (ms). */
  leadMs: number;
}

const lv = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const l = lv(level);
  const pads = l <= 3 ? 4 : l <= 6 ? 6 : 9;
  return {
    pads,
    cols: pads === 4 ? 2 : 3,
    rounds: short ? 4 : 6,
    startLength: 2 + Math.ceil(l / 2),
    maxLength: 14,
    onMs: Math.round((l >= 7 ? 450 : 600) * timeScale),
    offMs: Math.round(250 * timeScale),
    leadMs: Math.round(700 * timeScale),
  };
}

/** The sequence for one round. Its length depends on earlier rounds, so it is generated per round. */
export function makeSequence(p: Params, seed: number, round: number, length: number): number[] {
  const rng = createRng(seed).fork(500 + round * 37 + length);
  const out: number[] = [];
  for (let i = 0; i < length; i++) {
    let pad = rng.int(0, p.pads - 1);
    if (pad === out[i - 1]) pad = (pad + rng.int(1, p.pads - 1)) % p.pads; // no immediate repeats
    out.push(pad);
  }
  return out;
}

/** One step longer after a perfect round; the same length after a mistake. */
export const nextLength = (p: Params, length: number, perfect: boolean) => (perfect ? Math.min(p.maxLength, length + 1) : length);

export const playbackDuration = (p: Params, length: number) => p.leadMs + length * (p.onMs + p.offMs);
