import { hashSeed } from '@/core/rng';

/**
 * Home headline. Short, warm, never a health claim, never guilt. One line per day
 * per state, rotating by date so it changes daily but not on every render.
 */
type Lines = { en: string[]; ar: string[] };

export const HEADLINES: Record<'start' | 'going' | 'done', Lines> = {
  start: {
    en: ['One small step today.', 'Start with one game.', 'A few quiet minutes, just for you.', 'Your pace. Your minutes.', 'Begin wherever feels easy.'],
    ar: ['خطوة صغيرة اليوم.', 'ابدأ بلعبة واحدة.', 'دقائق هادئة لك وحدك.', 'بإيقاعك أنت، وفي وقتك.', 'ابدأ من حيث تشعر بالراحة.'],
  },
  going: {
    en: ['Nicely done. Keep your pace.', 'You have started. That counts.', 'One more when you are ready.', 'Steady is better than fast.'],
    ar: ['أحسنت. حافظ على إيقاعك.', 'بدأت، وهذا يُحسب لك.', 'تمرين آخر حين تكون جاهزاً.', 'الثبات أهم من السرعة.'],
  },
  done: {
    en: ['Today’s training is done.', 'Done for today. Enjoy a break.', 'That’s today. See you tomorrow.'],
    ar: ['أنجزت تدريب اليوم.', 'انتهيت لليوم. استمتع باستراحة.', 'هذا كل شيء لليوم. نلقاك غداً.'],
  },
};

export function headlineFor(day: string, state: keyof typeof HEADLINES, lang: 'en' | 'ar'): string {
  const lines = HEADLINES[state][lang];
  return noWidow(lines[hashSeed(`${state}:${day}`) % lines.length]);
}

/**
 * Joins the last two words with a no-break space, so a title that wraps never leaves one word alone
 * on its last line ("خطوة صغيرة / اليوم." becomes "خطوة / صغيرة اليوم.").
 */
export function noWidow(text: string): string {
  const words = text.trim().split(' ');
  return words.length < 3 ? text : `${words.slice(0, -1).join(' ')}\u00A0${words[words.length - 1]}`;
}
