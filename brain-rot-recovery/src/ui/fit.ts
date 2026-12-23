import { fontFamily } from '@/theme/tokens';

import { ADVANCE, ADVANCE_CHARS } from './advance.generated';

/**
 * Text fitting from the app font's own glyph widths (scripts/advance-widths.py). A line can break between words but
 * never inside one without splitting it ("Classificatio / n"), so before drawing a title we check that its widest
 * unbreakable piece fits the column at the current size, and shrink the title or keep words apart when it does not.
 */
export type FontWeight = keyof typeof fontFamily;

/** Rendering differs a little from the font's advances (hinting, fallback glyphs): estimates err wide by this much. */
export const FIT_SAFETY = 1.05;

const INDEX = new Map<string, number>(Array.from(ADVANCE_CHARS).map((ch, i) => [ch, i]));
const WIDEST: Record<FontWeight, number> = {
  regular: Math.max(...ADVANCE.regular),
  medium: Math.max(...ADVANCE.medium),
  semibold: Math.max(...ADVANCE.semibold),
  bold: Math.max(...ADVANCE.bold),
};

/** Width of a string in em. Characters the table does not know count as the widest one it does. */
export function emWidth(text: string, weight: FontWeight): number {
  const table = ADVANCE[weight];
  let em = 0;
  for (const ch of text) {
    // Arabic marks (tashkeel) sit on their letter and take no width.
    if (ch >= '\u064B' && ch <= '\u0652') continue;
    const i = INDEX.get(ch);
    em += i === undefined ? WIDEST[weight] : table[i];
  }
  return em;
}

/** The pieces a line cannot break inside: words, and words held together by a no-break space (U+00A0). */
export function unbreakable(text: string): string[] {
  return text.split(/[ \t\n]+/).filter(Boolean);
}

/** Width in em of the widest unbreakable piece. */
export function widestPieceEm(text: string, weight: FontWeight): number {
  return Math.max(0, ...unbreakable(text).map((w) => emWidth(w, weight)));
}

/** Whether a piece fits on one line of the column at this size (px). */
export function fitsColumn(piece: string, size: number, column: number, weight: FontWeight): boolean {
  return emWidth(piece, weight) * size * FIT_SAFETY <= column;
}

/** The largest size, up to `size`, at which every word of `text` fits the column whole. */
export function sizeForColumn(text: string, size: number, column: number, weight: FontWeight): number {
  const em = widestPieceEm(text, weight) * FIT_SAFETY;
  return em > 0 && em * size > column ? Math.floor(column / em) : size;
}

/**
 * Joins the last two words with a no-break space, so a title that wraps does not end on one word alone. Only for three
 * words or more, so the line can still break somewhere, and only when the joined pair fits the column at this size:
 * a joined pair wider than its column would have to break inside a word ("Your minute / s.").
 */
export function joinLastWordsIfFits(text: string, size: number, column: number, weight: FontWeight): string {
  const trimmed = text.trimEnd();
  if (trimmed.trim().split(' ').length < 3) return text;
  const i = trimmed.lastIndexOf(' ');
  const pair = trimmed.slice(trimmed.lastIndexOf(' ', i - 1) + 1);
  return fitsColumn(pair.replace(' ', '\u00A0'), size, column, weight) ? `${text.slice(0, i)}\u00A0${text.slice(i + 1)}` : text;
}
