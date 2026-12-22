/**
 * Tiny typed i18n core (no runtime dependency).
 * - Dictionaries are plain nested objects; `ar` must have exactly the shape of `en`
 *   (enforced by TypeScript), so a missing translation fails the type check.
 * - Plurals follow CLDR categories. Arabic needs all six (zero/one/two/few/many/other),
 *   implemented here because Hermes does not ship `Intl.PluralRules` on every platform.
 */

export type Lang = 'en' | 'ar';
export const LANGS: Lang[] = ['ar', 'en'];

export interface Plural {
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
}

export type PluralCategory = keyof Plural;

export function pluralCategory(lang: Lang, n: number): PluralCategory {
  // A fraction ("0.28 seconds", "1.5 ثانية") takes the general form in both languages (CLDR).
  if (!Number.isInteger(n)) return 'other';
  const i = Math.abs(n);
  if (lang === 'ar') {
    if (i === 0) return 'zero';
    if (i === 1) return 'one';
    if (i === 2) return 'two';
    const mod = i % 100;
    if (mod >= 3 && mod <= 10) return 'few';
    if (mod >= 11 && mod <= 99) return 'many';
    return 'other';
  }
  return i === 1 ? 'one' : 'other';
}

export function isPlural(v: unknown): v is Plural {
  return typeof v === 'object' && v !== null && 'other' in v && typeof (v as Plural).other === 'string';
}

export type Params = Record<string, string | number>;

export function interpolate(template: string, params?: Params): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match,
  );
}

export function resolvePlural(lang: Lang, value: Plural, count: number): string {
  // English has no grammatical zero, but a written zero form ("Not played yet") reads better than "0 times".
  if (count === 0 && value.zero !== undefined) return value.zero;
  return value[pluralCategory(lang, count)] ?? value.other;
}

/** Turns `{ a: { b: 'x' } }` into the union `'a.b'`, stopping at strings and plurals. */
export type Leaves<T> = T extends string
  ? never
  : T extends Plural
    ? never
    : {
        [K in keyof T & string]: T[K] extends string | Plural ? K : `${K}.${Leaves<T[K]>}`;
      }[keyof T & string];

/** Same shape as `T` but with every string widened (so `ar` can satisfy `typeof en`). */
export type Widen<T> = T extends string
  ? string
  : T extends Plural
    ? Plural
    : { [K in keyof T]: Widen<T[K]> };

export function lookup(dict: unknown, path: string): unknown {
  let node: unknown = dict;
  for (const part of path.split('.')) {
    if (node === null || typeof node !== 'object') return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return node;
}

export function translate(lang: Lang, dict: unknown, key: string, params?: Params): string {
  const value = lookup(dict, key);
  if (typeof value === 'string') return interpolate(value, params);
  if (isPlural(value)) {
    const count = typeof params?.count === 'number' ? params.count : Number(params?.count ?? 0);
    return interpolate(resolvePlural(lang, value, count), params);
  }
  if (__DEV__) console.warn(`[i18n] missing key "${key}" (${lang})`);
  return key;
}

export const isRtlLang = (lang: Lang) => lang === 'ar';
