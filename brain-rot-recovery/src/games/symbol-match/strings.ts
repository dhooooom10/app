import type { BaseGameStrings } from '../types';

export interface SymbolMatchStrings extends BaseGameStrings {
  prompt: string;
  top: string;
  bottom: string;
}

export const strings: { en: SymbolMatchStrings; ar: SymbolMatchStrings } = {
  en: {
    name: 'Symbol Matching',
    tagline: 'Same or different? Look closely',
    rule: 'Compare the two rows and decide quickly whether they are exactly the same.',
    prompt: 'Are the two rows exactly the same?',
    top: 'Top row',
    bottom: 'Bottom row',
  },
  ar: {
    name: 'مطابقة الرموز',
    tagline: 'متطابقان أم مختلفان؟ دقّق النظر',
    rule: 'قارن بين الصفّين وقرّر بسرعة هل هما متطابقان تمامًا.',
    prompt: 'هل الصفّان متطابقان تمامًا؟',
    top: 'الصف العلوي',
    bottom: 'الصف السفلي',
  },
};
