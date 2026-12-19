import type { BaseGameStrings } from '../types';
import type { FigColor, FigKind } from './engine';

export interface PatternStrings extends BaseGameStrings {
  prompt: string;
  /** Screen-reader description of a figure. */
  describe: string;
  step: string;
  option: string;
  missing: string;
  kinds: Record<FigKind, string>;
  colors: Record<FigColor, string>;
  sizes: [string, string, string];
}

export const strings: { en: PatternStrings; ar: PatternStrings } = {
  en: {
    name: 'Pattern Recognition',
    tagline: 'Spot what comes next',
    rule: 'See how the figures change and pick the one that comes next.',
    prompt: 'Which figure comes next?',
    describe: '{kind}, {color}, {size}, ×{count}, turned {rotation}°',
    step: 'Figure {n}: {figure}',
    option: 'Option {n}: {figure}',
    missing: 'Missing figure',
    kinds: {
      circle: 'circle',
      square: 'square',
      triangle: 'triangle',
      diamond: 'diamond',
      star: 'star',
      hexagon: 'hexagon',
      cross: 'cross',
      heart: 'heart',
      moon: 'crescent',
      arrow: 'arrow',
    },
    colors: { blue: 'blue', orange: 'orange', purple: 'purple', teal: 'teal', red: 'red' },
    sizes: ['small', 'medium', 'large'],
  },
  ar: {
    name: 'التعرّف على الأنماط',
    tagline: 'اكتشف الشكل التالي',
    rule: 'لاحظ كيف تتغير الأشكال واختر الشكل الذي يأتي بعدها.',
    prompt: 'أي شكل يأتي بعد ذلك؟',
    describe: '{kind}، اللون: {color}، الحجم: {size}، العدد: {count}، الدوران: {rotation}°',
    step: 'الشكل {n}: {figure}',
    option: 'الخيار {n}: {figure}',
    missing: 'الشكل الناقص',
    kinds: {
      circle: 'دائرة',
      square: 'مربع',
      triangle: 'مثلث',
      diamond: 'معيّن',
      star: 'نجمة',
      hexagon: 'سداسي',
      cross: 'علامة زائد',
      heart: 'قلب',
      moon: 'هلال',
      arrow: 'سهم',
    },
    colors: { blue: 'أزرق', orange: 'برتقالي', purple: 'بنفسجي', teal: 'فيروزي', red: 'أحمر' },
    sizes: ['صغير', 'متوسط', 'كبير'],
  },
};

export function describeFigure(s: PatternStrings, f: { kind: FigKind; color: FigColor; size: 0 | 1 | 2; count: number; rotation: number }) {
  return s.describe
    .replace('{kind}', s.kinds[f.kind])
    .replace('{color}', s.colors[f.color])
    .replace('{size}', s.sizes[f.size])
    .replace('{count}', String(f.count))
    .replace('{rotation}', String(f.rotation));
}
