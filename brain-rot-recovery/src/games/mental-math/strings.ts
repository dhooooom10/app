import type { BaseGameStrings } from '../types';

export interface MentalMathStrings extends BaseGameStrings {
  solve: string;
  /** {pct}% of {of} */
  percentOf: string;
  /** {x} = right answer */
  answerWas: string;
}

export const strings: { en: MentalMathStrings; ar: MentalMathStrings } = {
  en: {
    name: 'Mental Math',
    tagline: 'Calculate in your head',
    rule: 'Work out each answer in your head and type it in.',
    solve: 'Type the answer',
    percentOf: '{pct}% of {of}',
    answerWas: 'The answer is {x}',
  },
  ar: {
    name: 'الحساب الذهني',
    tagline: 'احسب في ذهنك',
    rule: 'احسب كل إجابة في ذهنك ثم اكتبها.',
    solve: 'اكتب الإجابة',
    percentOf: '{pct}% من {of}',
    answerWas: 'الإجابة هي {x}',
  },
};
