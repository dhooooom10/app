import type { BaseGameStrings } from '../types';

export interface SpotDifferenceStrings extends BaseGameStrings {
  prompt: (left: number) => string;
  allFound: string;
  spot: string;
  original: string;
}

export const strings: { en: SpotDifferenceStrings; ar: SpotDifferenceStrings } = {
  en: {
    name: 'Spot the Difference',
    tagline: 'Compare two pictures closely',
    rule: 'Compare the two panels and tap each difference on the bottom one.',
    prompt: (left) => (left === 1 ? '1 difference left' : `${left} differences left`),
    allFound: 'All differences found',
    spot: 'Spot',
    original: 'Original picture',
  },
  ar: {
    name: 'اكتشف الفرق',
    tagline: 'قارن بين صورتين بدقة',
    rule: 'قارن بين اللوحتين واضغط على كل اختلاف في اللوحة السفلية.',
    prompt: (left) => (left === 1 ? 'بقي اختلاف واحد' : left === 2 ? 'بقي اختلافان' : `بقيت ${left} اختلافات`),
    allFound: 'وجدت كل الاختلافات',
    spot: 'موضع',
    original: 'الصورة الأصلية',
  },
};
