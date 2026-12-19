import type { BaseGameStrings } from '../types';

export interface OddOneStrings extends BaseGameStrings {
  prompt: string;
  item: string;
}

export const strings: { en: OddOneStrings; ar: OddOneStrings } = {
  en: {
    name: 'Find the Odd One',
    tagline: 'Spot the one that doesn’t belong',
    rule: 'All items look alike except one — tap the one that is different.',
    prompt: 'Tap the item that is different',
    item: 'Item',
  },
  ar: {
    name: 'المختلف',
    tagline: 'اكتشف العنصر الذي لا ينتمي للمجموعة',
    rule: 'كل العناصر متشابهة إلا واحدًا — اضغط على العنصر المختلف.',
    prompt: 'اضغط على العنصر المختلف',
    item: 'عنصر',
  },
};
