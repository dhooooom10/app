import type { BaseGameStrings } from '../types';

export interface NumberCompareStrings extends BaseGameStrings {
  larger: string;
  smaller: string;
}

export const strings: { en: NumberCompareStrings; ar: NumberCompareStrings } = {
  en: {
    name: 'Number Comparison',
    tagline: 'Which is bigger? Decide fast',
    rule: 'Read the cue, then tap the larger or the smaller number as quickly as you can.',
    larger: 'Tap the LARGER',
    smaller: 'Tap the SMALLER',
  },
  ar: {
    name: 'مقارنة الأعداد',
    tagline: 'أيهما أكبر؟ قرّر بسرعة',
    rule: 'اقرأ التعليمة ثم اضغط على العدد الأكبر أو الأصغر بأسرع ما يمكن.',
    larger: 'اضغط على الأكبر',
    smaller: 'اضغط على الأصغر',
  },
};
