import type { BaseGameStrings } from '../types';

export interface MentalPatienceStrings extends BaseGameStrings {
  check: string;
  erase: string;
  cell: string;
  empty: string;
  given: string;
  pickCell: string;
  allGood: string;
  needsLook: string;
  solved: string;
  revealTitle: string;
  revealBody: string;
  keepTrying: string;
  numberLabel: string;
}

export const strings: { en: MentalPatienceStrings; ar: MentalPatienceStrings } = {
  en: {
    name: 'Mental Patience',
    tagline: 'A calm mini Sudoku',
    rule: 'Fill the grid so every row, column and box has each number once.',
    check: 'Check',
    erase: 'Erase',
    cell: 'Row {r}, column {c}: {v}',
    empty: 'empty',
    given: 'given',
    pickCell: 'Pick an empty cell, then a number.',
    allGood: 'So far, so good.',
    needsLook: 'Some cells need another look.',
    solved: 'Solved — well done.',
    revealTitle: 'Show the solution?',
    revealBody: 'This puzzle will end and count as not solved.',
    keepTrying: 'Keep trying',
    numberLabel: 'Number {n}',
  },
  ar: {
    name: 'الصبر الذهني',
    tagline: 'سودوكو صغيرة بهدوء',
    rule: 'املأ الشبكة بحيث يظهر كل رقم مرة واحدة في كل صف وعمود ومربع.',
    check: 'تحقق',
    erase: 'مسح',
    cell: 'الصف {r}، العمود {c}: {v}',
    empty: 'فارغة',
    given: 'ثابتة',
    pickCell: 'اختر خانة فارغة، ثم رقما.',
    allGood: 'كل شيء صحيح حتى الآن.',
    needsLook: 'بعض الخانات تحتاج إلى مراجعة.',
    solved: 'تم الحل — أحسنت.',
    revealTitle: 'عرض الحل؟',
    revealBody: 'ستنتهي هذه الأحجية وتحتسب غير محلولة.',
    keepTrying: 'سأواصل المحاولة',
    numberLabel: 'الرقم {n}',
  },
};
