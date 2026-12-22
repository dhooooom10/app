import type { Lang } from '@/i18n/core';

import { shapeName, type ItemShape } from '../kit/items';
import type { Card } from './engine';

/**
 * How a card face is drawn. Faces use the Memory colour only, so pairs are told apart by shape and,
 * when two pairs share a shape (there are 10 shapes and up to 12 pairs), by fill style.
 * Pure rendering choice: the deck, the pairs and the scoring are untouched.
 */
export type FaceStyle = 'solid' | 'outline' | 'dot';

const ORDER: FaceStyle[] = ['solid', 'outline', 'dot'];

/** Style of each pair, indexed by `card.pair`: the first pair with a shape is solid, the next outlined, the next outlined with a dot. */
export function faceStyles(deck: readonly Card[]): FaceStyle[] {
  const shapeOf = new Map<number, ItemShape>();
  for (const card of deck) if (!shapeOf.has(card.pair)) shapeOf.set(card.pair, card.item.shape);
  const seen = new Map<ItemShape, number>();
  const out: FaceStyle[] = [];
  for (const pair of [...shapeOf.keys()].sort((a, b) => a - b)) {
    const shape = shapeOf.get(pair)!;
    const n = seen.get(shape) ?? 0;
    seen.set(shape, n + 1);
    out[pair] = ORDER[Math.min(n, ORDER.length - 1)];
  }
  return out;
}

const AR_GENDER: Record<ItemShape, 'm' | 'f'> = {
  circle: 'f',
  square: 'm',
  triangle: 'm',
  diamond: 'm',
  star: 'f',
  hexagon: 'm',
  cross: 'f',
  heart: 'm',
  pentagon: 'm',
  moon: 'm',
};

/** "outlined circle" / "دائرة مفرغة": what a sighted player sees, for screen readers. */
export function describeFace(lang: Lang, shape: ItemShape, style: FaceStyle): string {
  const noun = shapeName(lang, shape);
  if (lang === 'ar') {
    const hollow = AR_GENDER[shape] === 'f' ? 'مفرغة' : 'مفرغ';
    return style === 'solid' ? noun : style === 'outline' ? `${noun} ${hollow}` : `${noun} ${hollow} بنقطة`;
  }
  return style === 'solid' ? noun : style === 'outline' ? `outlined ${noun}` : `outlined ${noun} with a dot`;
}
