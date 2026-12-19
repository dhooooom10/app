import type { BaseGameStrings } from '../types';

export interface MissingPieceStrings extends BaseGameStrings {
  prompt: string;
  gridLabel: string;
  option: string;
  /** Colour names by index, for screen readers. */
  colors: [string, string, string, string];
}

export const strings: { en: MissingPieceStrings; ar: MissingPieceStrings } = {
  en: {
    name: 'Missing Piece',
    tagline: 'Complete the pattern',
    rule: 'Find the rule in the grid and pick the piece that fills the gap.',
    prompt: 'Which piece completes the grid?',
    gridLabel: '{g} by {g} grid with a missing piece',
    option: 'Piece {n}: {cells}',
    colors: ['blue', 'orange', 'grey with a dot', 'pink with a diamond'],
  },
  ar: {
    name: 'القطعة الناقصة',
    tagline: 'أكمل النمط',
    rule: 'اكتشف القاعدة في الشبكة واختر القطعة التي تملأ الفراغ.',
    prompt: 'أي قطعة تكمل الشبكة؟',
    gridLabel: 'شبكة {g} في {g} تنقصها قطعة',
    option: 'القطعة {n}: {cells}',
    colors: ['أزرق', 'برتقالي', 'رمادي بنقطة', 'وردي بمعيّن'],
  },
};

export function describeBlock(s: MissingPieceStrings, block: number[][], sep: string) {
  return block.map((row) => row.map((v) => s.colors[v]).join(sep)).join(' / ');
}
