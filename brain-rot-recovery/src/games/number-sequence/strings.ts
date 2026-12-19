import type { BaseGameStrings } from '../types';

export interface NumberSequenceStrings extends BaseGameStrings {
  prompt: string;
  /** Read out instead of "?" by screen readers. */
  blank: string;
  sequenceLabel: string;
}

export const strings: { en: NumberSequenceStrings; ar: NumberSequenceStrings } = {
  en: {
    name: 'Number Sequence',
    tagline: 'Find the rule, fill the gap',
    rule: 'Work out the rule behind the numbers and pick the one that replaces “?”.',
    prompt: 'Which number replaces the “?”',
    blank: 'blank',
    sequenceLabel: 'Sequence: {terms}',
  },
  ar: {
    name: 'متتالية الأرقام',
    tagline: 'اكتشف القاعدة وأكمل الفراغ',
    rule: 'اكتشف القاعدة التي تربط الأرقام واختر الرقم الذي مكان علامة «؟».',
    prompt: 'ما الرقم الذي مكان علامة «؟»',
    blank: 'فراغ',
    sequenceLabel: 'المتتالية: {terms}',
  },
};
