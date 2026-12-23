import { fontFamily } from '@/theme/tokens';

import { ADVANCE, ADVANCE_CHARS, ARABIC_FORM_CHARS, ARABIC_FORMS, ARABIC_RIGHT_JOINING, SHAPED, SHAPED_WEIGHTS } from './advance.generated';

/**
 * Text fitting from the app font's own glyph widths (scripts/advance-widths.py). A line can break between words but
 * never inside one without splitting it ("Classificatio / n"), so before drawing a title we check that its widest
 * unbreakable piece fits the column at the current size, and shrink the title or keep words apart when it does not.
 */
export type FontWeight = keyof typeof fontFamily;

/** Rendering differs a little from the font's advances (hinting, fallback glyphs): estimates err wide by this much. */
export const FIT_SAFETY = 1.05;

/**
 * An Arabic word that is not in the shaped table is estimated from its letters' positional forms. Contextual alternates
 * and kerning make a few shaped words up to 9% wider than that (for example «ري»), so such words take this extra margin.
 */
export const ARABIC_ESTIMATE_MARGIN = 1.05;

const INDEX = new Map<string, number>(Array.from(ADVANCE_CHARS).map((ch, i) => [ch, i]));
const FORM_INDEX = new Map<string, number>(Array.from(ARABIC_FORM_CHARS).map((ch, i) => [ch, i]));
const RIGHT_JOINING = new Set(Array.from(ARABIC_RIGHT_JOINING));
const TATWEEL = '\u0640';
const WIDEST: Record<FontWeight, number> = {
  regular: Math.max(...ADVANCE.regular),
  medium: Math.max(...ADVANCE.medium),
  semibold: Math.max(...ADVANCE.semibold),
  bold: Math.max(...ADVANCE.bold),
};

/** Arabic marks (tashkeel) sit on their letter and take no width. */
const isMark = (ch: string) => (ch >= '\u064B' && ch <= '\u0652') || ch === '\u0670';
/** Can connect to the letter after it (dual-joining letters and tatweel). */
const joinsNext = (ch: string | undefined) => ch !== undefined && (ch === TATWEEL || (FORM_INDEX.has(ch) && !RIGHT_JOINING.has(ch)));
/** Can connect to the letter before it. */
const joinsPrev = (ch: string | undefined) => ch !== undefined && (ch === TATWEEL || FORM_INDEX.has(ch));

/** Width in em from the letters: each Arabic letter in the form its neighbours give it, as the text engine shapes it. */
export function lettersEm(word: string, weight: FontWeight): number {
  const chars = Array.from(word).filter((ch) => !isMark(ch));
  const table = ADVANCE[weight];
  const forms = ARABIC_FORMS[weight];
  let em = 0;
  chars.forEach((ch, i) => {
    const f = FORM_INDEX.get(ch);
    if (f !== undefined) {
      const before = joinsNext(chars[i - 1]);
      const after = !RIGHT_JOINING.has(ch) && joinsPrev(chars[i + 1]);
      em += forms[f * 4 + (before && after ? 2 : before ? 3 : after ? 1 : 0)];
      return;
    }
    const k = INDEX.get(ch);
    em += k === undefined ? WIDEST[weight] : table[k];
  });
  return /[\u0600-\u06FF]/.test(word) ? em * ARABIC_ESTIMATE_MARGIN : em;
}

/** Width of one word in em: its shaped width when the table has it, otherwise from its letters. */
function wordEm(word: string, weight: FontWeight): number {
  const w = (SHAPED_WEIGHTS as readonly string[]).indexOf(weight);
  const shaped = w < 0 ? undefined : SHAPED[word]?.[w];
  return shaped ?? lettersEm(word, weight);
}

/** Width of a string in em. Characters the table does not know count as the widest one it does. */
export function emWidth(text: string, weight: FontWeight): number {
  const nbsp = ADVANCE[weight][INDEX.get('\u00A0') ?? 0];
  const parts = text.split('\u00A0');
  return parts.reduce((em, part) => em + wordEm(part, weight), 0) + (parts.length - 1) * nbsp;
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
