import type { BaseGameStrings } from '../types';

export interface ReadRememberStrings extends BaseGameStrings {
  readHint: string;
  ready: string;
  storyLabel: string;
}

export const strings: { en: ReadRememberStrings; ar: ReadRememberStrings } = {
  en: {
    name: 'Read & Remember',
    tagline: 'Read calmly, then answer from memory',
    rule: 'Read the short story at your own pace, then answer questions about it.',
    readHint: 'No timer. The story will be hidden when you continue.',
    ready: 'I’ve read it',
    storyLabel: 'Story',
  },
  ar: {
    name: 'اقرأ وتذكر',
    tagline: 'اقرأ بهدوء ثم أجب من الذاكرة',
    rule: 'اقرأ القصة القصيرة على مهلك، ثم أجب عن أسئلة حولها.',
    readHint: 'لا يوجد مؤقت. ستختفي القصة عندما تتابع.',
    ready: 'انتهيت من القراءة',
    storyLabel: 'القصة',
  },
};
