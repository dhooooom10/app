import { createRng } from '@/core/rng';

export const SA_COLORS = ['blue', 'orange', 'green', 'purple'] as const;
export const SA_SHAPES = ['circle', 'square', 'triangle', 'star'] as const;
export type SaColor = (typeof SA_COLORS)[number];
export type SaShape = (typeof SA_SHAPES)[number];

export interface Params {
  rounds: number;
  rows: number;
  cols: number;
  targets: number;
  /** From level 4 the rule combines colour AND shape. */
  conjunction: boolean;
  /** Share of non-targets that share one feature with the target (conjunction only). */
  lureShare: number;
  limitMs: number;
}

export type Rule = { color?: SaColor; shape?: SaShape };

export interface Item {
  color: SaColor;
  shape: SaShape;
}

export interface Round {
  rule: Rule;
  rows: number;
  cols: number;
  items: Item[];
}

const lvl = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

const SIZES: [rows: number, cols: number][] = [
  [4, 3],
  [4, 4],
  [5, 4],
  [5, 4],
  [5, 5],
  [6, 5],
  [6, 5],
  [6, 6],
  [6, 6],
  [6, 6],
];

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const L = lvl(level);
  const [rows, cols] = SIZES[L - 1];
  return {
    rounds: short ? 3 : 4,
    rows,
    cols,
    targets: Math.min(6, 3 + Math.floor((L - 1) / 3)),
    conjunction: L >= 4,
    lureShare: L >= 4 ? Math.min(0.9, 0.5 + (L - 4) * 0.07) : 0,
    limitMs: Math.round(25000 * timeScale),
  };
}

export const matches = (rule: Rule, item: Item) =>
  (rule.color === undefined || rule.color === item.color) && (rule.shape === undefined || rule.shape === item.shape);

export function makeRounds(p: Params, seed: number): Round[] {
  const rng = createRng(seed);
  const out: Round[] = [];
  const n = p.rows * p.cols;
  for (let r = 0; r < p.rounds; r++) {
    const color = rng.pick(SA_COLORS);
    const shape = rng.pick(SA_SHAPES);
    const rule: Rule = p.conjunction ? { color, shape } : rng.chance(0.5) ? { color } : { shape };
    const items: Item[] = [];
    for (let i = 0; i < p.targets; i++) {
      items.push({ color: rule.color ?? rng.pick(SA_COLORS), shape: rule.shape ?? rng.pick(SA_SHAPES) });
    }
    while (items.length < n) {
      let item: Item;
      if (p.conjunction && rng.chance(p.lureShare)) {
        // A lure shares exactly one feature with the target.
        item = rng.chance(0.5)
          ? { color, shape: rng.pick(SA_SHAPES.filter((s) => s !== shape)) }
          : { color: rng.pick(SA_COLORS.filter((c) => c !== color)), shape };
      } else {
        item = { color: rng.pick(SA_COLORS), shape: rng.pick(SA_SHAPES) };
      }
      if (!matches(rule, item)) items.push(item);
    }
    out.push({ rule, rows: p.rows, cols: p.cols, items: rng.shuffle(items) });
  }
  return out;
}

export const targetIndexes = (round: Round) =>
  round.items.map((it, i) => (matches(round.rule, it) ? i : -1)).filter((i) => i >= 0);

/** hits − ½ × false alarms, relative to the number of targets, clamped to [0, 1]. */
export function accuracyOf(hits: number, falseAlarms: number, targets: number) {
  if (targets <= 0) return 0;
  return Math.max(0, Math.min(1, (hits - 0.5 * falseAlarms) / targets));
}
