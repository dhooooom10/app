/**
 * Shape + colour "items" shared by the visual memory games (memory cards,
 * visual memory, sequence memory, focus timer). Pure: no React here.
 */
import type { Rng } from '@/core/rng';
import type { Lang } from '@/i18n/core';

export const ITEM_COLORS = ['red', 'blue', 'green', 'orange', 'purple', 'teal', 'pink', 'gray'] as const;
export type ItemColor = (typeof ITEM_COLORS)[number];

export const ITEM_SHAPES = ['circle', 'square', 'triangle', 'diamond', 'star', 'hexagon', 'cross', 'heart', 'pentagon', 'moon'] as const;
export type ItemShape = (typeof ITEM_SHAPES)[number];

export interface Item {
  shape: ItemShape;
  color: ItemColor;
}

export const itemKey = (i: Item) => `${i.color}-${i.shape}`;
export const sameItem = (a: Item, b: Item) => a.shape === b.shape && a.color === b.color;

export const ALL_ITEMS: readonly Item[] = ITEM_SHAPES.flatMap((shape) => ITEM_COLORS.map((color) => ({ shape, color })));

/**
 * `n` different items that are as easy to tell apart as possible: first every
 * item gets a new shape AND a new colour, then a new shape, then a new colour,
 * then anything unused. Items in `exclude` are never returned, and their shapes
 * and colours count as already used.
 */
export function distinctItems(rng: Rng, n: number, exclude: readonly Item[] = []): Item[] {
  const all = rng.shuffle(ALL_ITEMS);
  const taken = new Set(exclude.map(itemKey));
  const shapes = new Set<string>(exclude.map((i) => i.shape));
  const colors = new Set<string>(exclude.map((i) => i.color));
  const passes: ((i: Item) => boolean)[] = [
    (i) => !shapes.has(i.shape) && !colors.has(i.color),
    (i) => !shapes.has(i.shape),
    (i) => !colors.has(i.color),
    () => true,
  ];
  const out: Item[] = [];
  for (const ok of passes) {
    for (const it of all) {
      if (out.length >= n) return out;
      if (taken.has(itemKey(it)) || !ok(it)) continue;
      out.push(it);
      taken.add(itemKey(it));
      shapes.add(it.shape);
      colors.add(it.color);
    }
  }
  return out;
}

// ---- Names (for accessibility labels and instructions) ----

type Gender = 'm' | 'f';

const EN_SHAPES: Record<ItemShape, string> = {
  circle: 'circle',
  square: 'square',
  triangle: 'triangle',
  diamond: 'diamond',
  star: 'star',
  hexagon: 'hexagon',
  cross: 'plus sign',
  heart: 'heart',
  pentagon: 'pentagon',
  moon: 'crescent',
};

const AR_SHAPES: Record<ItemShape, [string, Gender]> = {
  circle: ['دائرة', 'f'],
  square: ['مربع', 'm'],
  triangle: ['مثلث', 'm'],
  diamond: ['معين', 'm'],
  star: ['نجمة', 'f'],
  hexagon: ['شكل سداسي', 'm'],
  cross: ['علامة زائد', 'f'],
  heart: ['قلب', 'm'],
  pentagon: ['شكل خماسي', 'm'],
  moon: ['هلال', 'm'],
};

const EN_COLORS: Record<ItemColor, string> = {
  red: 'red',
  blue: 'blue',
  green: 'green',
  orange: 'orange',
  purple: 'purple',
  teal: 'teal',
  pink: 'pink',
  gray: 'grey',
};

/** Arabic colour adjectives agree with the noun: [masculine, feminine]. */
const AR_COLORS: Record<ItemColor, [string, string]> = {
  red: ['أحمر', 'حمراء'],
  blue: ['أزرق', 'زرقاء'],
  green: ['أخضر', 'خضراء'],
  orange: ['برتقالي', 'برتقالية'],
  purple: ['بنفسجي', 'بنفسجية'],
  teal: ['فيروزي', 'فيروزية'],
  pink: ['وردي', 'وردية'],
  gray: ['رمادي', 'رمادية'],
};

export function shapeName(lang: Lang, shape: ItemShape): string {
  return lang === 'ar' ? AR_SHAPES[shape][0] : EN_SHAPES[shape];
}

/** "red circle" / "دائرة حمراء" */
export function describeItem(lang: Lang, item: Item): string {
  if (lang === 'ar') {
    const [noun, gender] = AR_SHAPES[item.shape];
    const [m, f] = AR_COLORS[item.color];
    return `${noun} ${gender === 'f' ? f : m}`;
  }
  return `${EN_COLORS[item.color]} ${EN_SHAPES[item.shape]}`;
}
