import type { BaseGameStrings } from '../types';

export interface VisualMemoryStrings extends BaseGameStrings {
  study: string;
  pickSeen: string;
  done: string;
  /** {n} found of {total} */
  found: string;
  /** {n} = wrong picks */
  wrongPicks: string;
  selected: string;
}

export const strings: { en: VisualMemoryStrings; ar: VisualMemoryStrings } = {
  en: {
    name: 'Visual Memory',
    tagline: 'Remember what you saw',
    rule: 'Memorise the shapes, then pick out exactly the ones you saw.',
    study: 'Memorise these shapes',
    pickSeen: 'Tap every shape you saw, then Done',
    done: 'Done',
    found: 'Found {n} of {total}',
    wrongPicks: 'Wrong picks: {n}',
    selected: 'selected',
  },
  ar: {
    name: 'الذاكرة البصرية',
    tagline: 'تذكر ما رأيته',
    rule: 'احفظ الأشكال، ثم اختر الأشكال التي رأيتها فقط.',
    study: 'احفظ هذه الأشكال',
    pickSeen: 'اضغط كل شكل رأيته، ثم «تم»',
    done: 'تم',
    found: 'وجدت {n} من {total}',
    wrongPicks: 'اختيارات خاطئة: {n}',
    selected: 'محدد',
  },
};
