import type { BaseGameStrings } from '../types';

export interface SequenceMemoryStrings extends BaseGameStrings {
  repeat: string;
  /** {n} = steps in this round */
  steps: string;
  /** {n} of {total} steps were right */
  gotSteps: string;
}

export const strings: { en: SequenceMemoryStrings; ar: SequenceMemoryStrings } = {
  en: {
    name: 'Sequence Memory',
    tagline: 'Repeat the lights in order',
    rule: 'Watch which shapes light up, then tap them in the same order.',
    repeat: 'Tap the same order',
    steps: '{n} steps',
    gotSteps: '{n} of {total} steps right',
  },
  ar: {
    name: 'ذاكرة التسلسل',
    tagline: 'كرر الأضواء بالترتيب',
    rule: 'شاهد الأشكال التي تضيء، ثم اضغطها بالترتيب نفسه.',
    repeat: 'اضغط بالترتيب نفسه',
    steps: 'عدد الخطوات: {n}',
    gotSteps: 'صحيح: {n} من {total}',
  },
};
