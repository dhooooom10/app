/**
 * Product identity. The name is written in Latin capitals in every language
 * (it is a brand, not a phrase to translate). Everything that shows the name
 * (i18n appName, app.json, native locale files, privacy text) reads it from here
 * or is checked against it by src/constants/__tests__/brand.test.ts.
 *
 * Do NOT change the bundle id / Android package or the URL scheme with a rename:
 * that would break updates and deep links for existing users.
 */
export const APP_NAME = 'MIND RESET';

export const TAGLINE = {
  ar: 'أعد تشغيل عقلك',
  en: 'Restart your mind',
} as const;

/** Store identifiers that must stay stable across renames. */
export const STABLE_IDS = {
  bundleIdentifier: 'com.brainrotrecovery.app',
  androidPackage: 'com.brainrotrecovery.app',
  scheme: 'brainrotrecovery',
} as const;
