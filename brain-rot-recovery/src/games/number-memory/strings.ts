import type { BaseGameStrings } from '../types';

export interface NumberMemoryStrings extends BaseGameStrings {
  forwards: string;
  backwards: string;
  typeForwards: string;
  typeBackwards: string;
  /** {x} = the right digits */
  answerWas: string;
  /** {n} = number of digits */
  digits: string;
}

export const strings: { en: NumberMemoryStrings; ar: NumberMemoryStrings } = {
  en: {
    name: 'Number Memory',
    tagline: 'Remember a row of digits',
    rule: 'Watch the digits appear one by one, then type them in the same order.',
    forwards: 'Remember the order',
    backwards: 'This time: type them BACKWARDS',
    typeForwards: 'Type the digits in order',
    typeBackwards: 'Type the digits BACKWARDS (last one first)',
    answerWas: 'It was {x}',
    digits: '{n} digits',
  },
  ar: {
    name: 'ذاكرة الأرقام',
    tagline: 'تذكر سلسلة من الأرقام',
    rule: 'شاهد الأرقام تظهر واحداً تلو الآخر، ثم اكتبها بالترتيب نفسه.',
    forwards: 'تذكر الترتيب',
    backwards: 'هذه المرة: اكتبها بالعكس',
    typeForwards: 'اكتب الأرقام بالترتيب',
    typeBackwards: 'اكتب الأرقام بالعكس (من الأخير إلى الأول)',
    answerWas: 'الإجابة: {x}',
    digits: 'عدد الأرقام: {n}',
  },
};
