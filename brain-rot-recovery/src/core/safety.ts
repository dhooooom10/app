/**
 * Gentle support message for free-text input.
 *
 * MIND RESET is a training app. It does not assess, diagnose or counsel. If a person
 * types words that may mean they are in distress, the app shows one calm line that
 * points to a professional or someone they trust. Nothing is stored or sent anywhere;
 * the check runs on the device, on the text in the field only.
 */

/** Arabic search normalisation: strip diacritics and tatweel, unify letter forms, lower-case Latin. */
export function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\s\u200c\u200f\u200e]+/g, ' ')
    .trim();
}

/** Phrases, already normalised. Kept short and explicit to avoid false alarms on ordinary names. */
const PHRASES = [
  // English
  'suicide',
  'suicidal',
  'kill myself',
  'end my life',
  'want to die',
  'wanna die',
  'self harm',
  'self-harm',
  'hurt myself',
  'no reason to live',
  // Arabic (normalised: ا for أ/إ/آ, ي for ى, ه for ة)
  'انتحار',
  'انتحر',
  'اقتل نفسي',
  'انهي حياتي',
  'اريد ان اموت',
  'ابي اموت',
  'ابغي اموت',
  'بدي موت',
  'اوذي نفسي',
  'اذي نفسي',
  'ايذا النفس',
  'ايذاء النفس',
  'ما في سبب اعيش',
  'لا اريد ان اعيش',
];

export function mentionsCrisis(text: string): boolean {
  const t = normalizeForMatch(text);
  if (!t) return false;
  return PHRASES.some((p) => t.includes(p));
}
