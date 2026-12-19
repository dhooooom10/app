import type { BaseGameStrings } from '../types';
import type { Rule, SaColor, SaShape } from './engine';

export interface SelectiveAttentionStrings extends BaseGameStrings {
  ask: (rule: Rule) => string;
  found: string;
  done: string;
  item: (color: SaColor, shape: SaShape) => string;
}

type Gender = 'm' | 'f';

const EN_COLORS: Record<SaColor, string> = { blue: 'blue', orange: 'orange', green: 'green', purple: 'purple' };
const EN_SHAPES: Record<SaShape, [string, string]> = {
  circle: ['circle', 'circles'],
  square: ['square', 'squares'],
  triangle: ['triangle', 'triangles'],
  star: ['star', 'stars'],
};

const AR_COLORS: Record<SaColor, Record<Gender, string>> = {
  blue: { m: 'أزرق', f: 'زرقاء' },
  orange: { m: 'برتقالي', f: 'برتقالية' },
  green: { m: 'أخضر', f: 'خضراء' },
  purple: { m: 'بنفسجي', f: 'بنفسجية' },
};
const AR_SHAPES: Record<SaShape, { noun: string; g: Gender }> = {
  circle: { noun: 'دائرة', g: 'f' },
  square: { noun: 'مربع', g: 'm' },
  triangle: { noun: 'مثلث', g: 'm' },
  star: { noun: 'نجمة', g: 'f' },
};

export const strings: { en: SelectiveAttentionStrings; ar: SelectiveAttentionStrings } = {
  en: {
    name: 'Selective Attention',
    tagline: 'Pick out only what matters',
    rule: 'Read the rule, then tap every item that matches it — and nothing else.',
    ask: ({ color, shape }) =>
      color && shape ? `Tap every ${EN_COLORS[color]} ${EN_SHAPES[shape][0]}` : color ? `Tap every ${EN_COLORS[color]} shape` : `Tap every ${EN_SHAPES[shape!][0]}`,
    found: 'Found',
    done: 'Done',
    item: (color, shape) => `${EN_COLORS[color]} ${EN_SHAPES[shape][0]}`,
  },
  ar: {
    name: 'الانتباه الانتقائي',
    tagline: 'التقط المهم فقط',
    rule: 'اقرأ القاعدة ثم اضغط على كل عنصر يطابقها — ولا شيء غيره.',
    ask: ({ color, shape }) =>
      color && shape
        ? `اضغط على كل ${AR_SHAPES[shape].noun} ${AR_COLORS[color][AR_SHAPES[shape].g]}`
        : color
          ? `اضغط على كل شكل ${AR_COLORS[color].m}`
          : `اضغط على كل ${AR_SHAPES[shape!].noun}`,
    found: 'تم العثور',
    done: 'انتهيت',
    item: (color, shape) => `${AR_SHAPES[shape].noun} ${AR_COLORS[color][AR_SHAPES[shape].g]}`,
  },
};
