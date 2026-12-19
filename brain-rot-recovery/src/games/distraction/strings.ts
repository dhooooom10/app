import type { BaseGameStrings } from '../types';

export interface DistractionStrings extends BaseGameStrings {
  prompt: string;
  now: string;
  notices: string[];
}

export const strings: { en: DistractionStrings; ar: DistractionStrings } = {
  en: {
    name: 'Distraction Challenge',
    tagline: 'Stay on task while things pop up',
    rule: 'Tap the side the middle arrow points to — ignore the other arrows and any pop-ups.',
    prompt: 'Which way does the middle arrow point?',
    now: 'now',
    notices: ['New message', 'Trending now', 'Someone liked your post', 'Live now', '3 new followers', 'Don’t miss this!'],
  },
  ar: {
    name: 'تحدي المشتتات',
    tagline: 'حافظ على تركيزك رغم ما يظهر فجأة',
    rule: 'اضغط على الجهة التي يشير إليها السهم الأوسط — وتجاهل الأسهم الأخرى وأي تنبيهات.',
    prompt: 'إلى أي جهة يشير السهم الأوسط؟',
    now: 'الآن',
    notices: ['رسالة جديدة', 'رائج الآن', 'أُعجب أحدهم بمنشورك', 'بث مباشر الآن', '3 متابعين جدد', 'لا تفوّت هذا!'],
  },
};
