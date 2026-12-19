import type { BaseGameStrings } from '../types';

export interface ColorFocusStrings extends BaseGameStrings {
  askInk: string;
  askWord: string;
  colors: Record<'red' | 'blue' | 'green' | 'orange' | 'purple', string>;
}

export const strings: { en: ColorFocusStrings; ar: ColorFocusStrings } = {
  en: {
    name: 'Color Focus',
    tagline: 'Name the ink, not the word',
    rule: 'Tap the colour the word is printed in — ignore what the word says.',
    askInk: 'What colour is the ink?',
    askWord: 'What does the word say?',
    colors: { red: 'Red', blue: 'Blue', green: 'Green', orange: 'Orange', purple: 'Purple' },
  },
  ar: {
    name: 'تركيز الألوان',
    tagline: 'اختر لون الكتابة لا معنى الكلمة',
    rule: 'اضغط على اللون الذي كُتبت به الكلمة — وتجاهل معناها.',
    askInk: 'ما لون الكتابة؟',
    askWord: 'ماذا تقول الكلمة؟',
    colors: { red: 'أحمر', blue: 'أزرق', green: 'أخضر', orange: 'برتقالي', purple: 'بنفسجي' },
  },
};
