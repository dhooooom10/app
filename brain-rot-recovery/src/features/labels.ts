import type { ChallengeStatus } from '@/core/challenges';
import type { TKey, Translator } from '@/i18n';

/** Human-readable text for a daily or weekly challenge. */
export function challengeText(status: ChallengeStatus, t: Translator['t']): string {
  return t(`challenges.${status.kind}` as TKey, {
    target: status.target,
    skill: status.skill ? t(`skills.${status.skill}`) : '',
  });
}

/** Arabic weekday names without the article («أحد» for «الأحد»), short enough for seven chart columns. Sunday first. */
const AR_WEEKDAYS = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

/**
 * Short date label for chart buckets (falls back to ISO pieces if Intl is limited).
 * A day bucket is a short weekday in both languages, so the two charts read the same way.
 */
export function bucketLabel(start: string, period: 'day' | 'week' | 'month', lang: 'ar' | 'en'): string {
  const [y, m, d] = start.split('-').map(Number);
  const date = new Date(y, m - 1, d, 12);
  const locale = lang === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-US';
  try {
    if (period === 'day') return lang === 'en' ? date.toLocaleDateString(locale, { weekday: 'short' }) : AR_WEEKDAYS[date.getDay()];
    if (period === 'week') return `${d}/${m}`;
    return date.toLocaleDateString(locale, { month: 'short' });
  } catch {
    return period === 'month' ? String(m) : `${d}/${m}`;
  }
}
