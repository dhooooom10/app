import type { BaseGameStrings } from '../types';

export interface FocusTimerStrings extends BaseGameStrings {
  countThis: string;
  stay: string;
  howMany: string;
  /** {actual}, {answer} */
  result: string;
  /** {s} = seconds */
  timeLeft: string;
}

export const strings: { en: FocusTimerStrings; ar: FocusTimerStrings } = {
  en: {
    name: 'Focus Timer',
    tagline: 'Count calmly, without tapping',
    rule: 'Shapes appear one at a time — silently count how often the target shape appears, then type the total.',
    countThis: 'Count this shape',
    stay: 'Stay with it — just keep counting.',
    howMany: 'How many times did it appear?',
    result: 'It appeared {actual} times. You counted {answer}.',
    timeLeft: '{s} seconds left',
  },
  ar: {
    name: 'مؤقت التركيز',
    tagline: 'عد بهدوء دون أن تضغط',
    rule: 'تظهر الأشكال واحدا تلو الآخر — عد في ذهنك كم مرة يظهر الشكل المطلوب، ثم اكتب العدد.',
    countThis: 'عد هذا الشكل',
    stay: 'ابق معه، واستمر في العد.',
    howMany: 'كم مرة ظهر؟',
    result: 'عدد مرات الظهور: {actual} — عددك: {answer}',
    timeLeft: 'الثواني المتبقية: {s}',
  },
};
