import type { BaseGameStrings } from '../types';

export interface MovingTargetStrings extends BaseGameStrings {
  remember: (n: number) => string;
  select: (n: number) => string;
  result: (ok: number, n: number) => string;
  ball: string;
}

export const strings: { en: MovingTargetStrings; ar: MovingTargetStrings } = {
  en: {
    name: 'Moving Target',
    tagline: 'Track objects as they move',
    rule: 'Remember the highlighted balls, follow them with your eyes, then tap them when they stop.',
    remember: (n) => (n === 1 ? 'Remember the highlighted ball' : `Remember the ${n} highlighted balls`),
    select: (n) => (n === 1 ? 'Tap the ball you followed' : `Tap the ${n} balls you followed`),
    result: (ok, n) => `${ok} of ${n} correct`,
    ball: 'Ball',
  },
  ar: {
    name: 'الهدف المتحرك',
    tagline: 'تتبّع الأشياء وهي تتحرك',
    rule: 'تذكّر الكرات المميّزة وتابعها بعينيك، ثم اضغط عليها عندما تتوقف.',
    remember: (n) => (n === 1 ? 'تذكّر الكرة المميّزة' : n === 2 ? 'تذكّر الكرتين المميّزتين' : `تذكّر الكرات المميّزة (${n})`),
    select: (n) => (n === 1 ? 'اضغط على الكرة التي تابعتها' : n === 2 ? 'اضغط على الكرتين اللتين تابعتهما' : `اضغط على الكرات التي تابعتها (${n})`),
    result: (ok, n) => `${ok} من ${n} صحيحة`,
    ball: 'كرة',
  },
};
