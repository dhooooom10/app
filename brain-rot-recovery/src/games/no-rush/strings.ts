import type { BaseGameStrings } from '../types';
import type { SymbolKind } from './engine';

export interface NoRushStrings extends BaseGameStrings {
  question: string;
  balances: string;
  unknown: string;
  shapes: Record<SymbolKind, string>;
}

export const strings: { en: NoRushStrings; ar: NoRushStrings } = {
  en: {
    name: 'No Rush Challenge',
    tagline: 'Balance scales, one calm step at a time',
    rule: 'Use the balanced scales to find the number that balances the last one.',
    question: 'What number balances the last scale?',
    balances: '{left} balances {right}',
    unknown: 'how many',
    shapes: {
      circle: 'circle',
      square: 'square',
      triangle: 'triangle',
      diamond: 'diamond',
      star: 'star',
      hexagon: 'hexagon',
      heart: 'heart',
    },
  },
  ar: {
    name: 'تحدي بلا عجلة',
    tagline: 'موازين تحلها بهدوء خطوة بخطوة',
    rule: 'استخدم الموازين المتوازنة لتجد العدد الذي يوازن الميزان الأخير.',
    question: 'ما العدد الذي يوازن الميزان الأخير؟',
    balances: '{left} يوازن {right}',
    unknown: 'كم',
    shapes: {
      circle: 'دائرة',
      square: 'مربع',
      triangle: 'مثلث',
      diamond: 'معين',
      star: 'نجمة',
      hexagon: 'شكل سداسي',
      heart: 'قلب',
    },
  },
};
