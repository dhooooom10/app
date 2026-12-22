import type { BaseGameStrings } from '../types';

export interface ReactionStrings extends BaseGameStrings {
  wait: string;
  tap: string;
  dontTap: string;
  tooSoon: string;
  wellHeld: string;
  missed: string;
  tappedNoGo: string;
  wrongSide: string;
  zone: string;
  leftZone: string;
  rightZone: string;
  ms: (n: number) => string;
}

export const strings: { en: ReactionStrings; ar: ReactionStrings } = {
  en: {
    name: 'Reaction Test',
    tagline: 'React fast, but only when it’s time',
    rule: 'Wait for green, then tap as fast as you can. If it says “Don’t tap”, hold back.',
    wait: 'Wait…',
    tap: 'Tap!',
    dontTap: 'Don’t tap',
    tooSoon: 'Too soon',
    wellHeld: 'Well held',
    missed: 'Too slow',
    tappedNoGo: 'That was a “don’t tap”',
    wrongSide: 'Other side',
    zone: 'Reaction area',
    leftZone: 'Left side',
    rightZone: 'Right side',
    ms: (n) => `${n} ms`,
  },
  ar: {
    name: 'اختبار رد الفعل',
    tagline: 'تفاعل بسرعة، لكن في الوقت المناسب فقط',
    rule: 'انتظر اللون الأخضر ثم اضغط بأسرع ما يمكن، وإذا ظهر «لا تضغط» فلا تضغط.',
    wait: 'انتظر…',
    tap: 'اضغط!',
    dontTap: 'لا تضغط',
    tooSoon: 'مبكر جداً',
    wellHeld: 'أحسنت الانتظار',
    missed: 'بطيء جداً',
    tappedNoGo: 'كان المطلوب ألا تضغط',
    wrongSide: 'الجهة الأخرى',
    zone: 'منطقة رد الفعل',
    leftZone: 'الجهة اليسرى',
    rightZone: 'الجهة اليمنى',
    ms: (n) => `${n} ms`,
  },
};
