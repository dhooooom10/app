import type { BaseGameStrings } from '../types';

export interface SpatialMemoryStrings extends BaseGameStrings {
  remember: string;
  tapCells: string;
  /** {n} picked of {total} */
  picked: string;
  found: string;
  /** {row}, {col} */
  cell: string;
  lit: string;
}

export const strings: { en: SpatialMemoryStrings; ar: SpatialMemoryStrings } = {
  en: {
    name: 'Spatial Memory',
    tagline: 'Remember where the squares lit up',
    rule: 'Some squares light up for a moment — tap the same squares from memory.',
    remember: 'Remember the lit squares',
    tapCells: 'Tap the squares that lit up',
    picked: '{n} / {total}',
    found: 'Found {n} of {total}',
    cell: 'Row {row}, column {col}',
    lit: 'lit',
  },
  ar: {
    name: 'الذاكرة المكانية',
    tagline: 'تذكر أماكن المربعات المضيئة',
    rule: 'تضيء بعض المربعات للحظة — اضغط المربعات نفسها من ذاكرتك.',
    remember: 'تذكر المربعات المضيئة',
    tapCells: 'اضغط المربعات التي أضاءت',
    picked: '{n} / {total}',
    found: 'وجدت {n} من {total}',
    cell: 'الصف {row}، العمود {col}',
    lit: 'مضيء',
  },
};
