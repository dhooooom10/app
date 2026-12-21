import { getLocales } from 'expo-localization';
import { useMemo } from 'react';
import { I18nManager, Platform } from 'react-native';

import { useApp } from '@/state/store';

import { ar } from './ar';
import { isRtlLang, translate, type Lang, type Leaves, type Params } from './core';
import { en, type Dict } from './en';

export type { Lang } from './core';
export type TKey = Leaves<Dict>;

const DICTS: Record<Lang, unknown> = { en, ar };

export interface Translator {
  lang: Lang;
  /** True when the current layout runs right-to-left. */
  rtl: boolean;
  t: (key: TKey, params?: Params) => string;
  /** Pick the value for the current language from a `{ en, ar }` pair (used by per-game strings). */
  pick: <T>(pair: { en: T; ar: T }) => T;
  num: (n: number, digits?: number) => string;
  pct: (fraction: number) => string;
  date: (epochMs: number) => string;
}

/** Layout direction actually in effect (native: I18nManager; web: the <html dir> we set). */
export function layoutIsRTL(lang: Lang): boolean {
  return Platform.OS === 'web' ? isRtlLang(lang) : I18nManager.isRTL;
}

export function makeTranslator(lang: Lang): Translator {
  const dict = DICTS[lang];
  // Western digits are used in both languages (common in Saudi/Gulf apps and clearer in games).
  // The calendar is set explicitly: a phone in the Saudi region defaults to Hijri, and every other
  // date in the app (charts, weeks, plans) is Gregorian.
  const numberLocale = lang === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-US-u-ca-gregory';
  return {
    lang,
    rtl: layoutIsRTL(lang),
    t: (key, params) => translate(lang, dict, key, params),
    pick: (pair) => pair[lang],
    num: (n, digits = 0) => {
      const fixed = n.toFixed(digits);
      return digits === 0 ? String(Math.round(n)) : fixed;
    },
    pct: (fraction) => `${Math.round(fraction * 100)}%`,
    date: (epochMs) => {
      try {
        return new Date(epochMs).toLocaleDateString(numberLocale, { day: 'numeric', month: 'short', year: 'numeric' });
      } catch {
        return new Date(epochMs).toISOString().slice(0, 10);
      }
    },
  };
}

export function useT(): Translator {
  const lang = useApp((s) => s.settings.language);
  return useMemo(() => makeTranslator(lang), [lang]);
}

/** Device language on first launch (Arabic if the device prefers Arabic, otherwise English). */
export function deviceLanguage(): Lang {
  try {
    const code = getLocales()[0]?.languageCode;
    return code === 'ar' ? 'ar' : 'en';
  } catch {
    return 'ar';
  }
}

/**
 * Applies the layout direction for a language.
 * Returns true when a native reload is required (React Native reads RTL at startup).
 */
export function applyDirection(lang: Lang): boolean {
  const rtl = isRtlLang(lang);
  if (Platform.OS === 'web') {
    if (typeof document !== 'undefined') {
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
      document.documentElement.lang = lang;
    }
    return false;
  }
  I18nManager.allowRTL(true);
  if (I18nManager.isRTL !== rtl) {
    I18nManager.forceRTL(rtl);
    I18nManager.swapLeftAndRightInRTL(true);
    return true;
  }
  return false;
}
