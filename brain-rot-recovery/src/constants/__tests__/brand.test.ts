import appJson from '../../../app.json';
import arLocale from '../../../locales/ar.json';
import enLocale from '../../../locales/en.json';
import { ar } from '@/i18n/ar';
import { en } from '@/i18n/en';

import { APP_NAME, STABLE_IDS, TAGLINE } from '../brand';

describe('brand name has one source', () => {
  it('shows the same name everywhere', () => {
    expect(en.common.appName).toBe(APP_NAME);
    expect(ar.common.appName).toBe(APP_NAME);
    expect(appJson.expo.name).toBe(APP_NAME);
    for (const loc of [enLocale, arLocale]) {
      expect(loc.ios.CFBundleDisplayName).toBe(APP_NAME);
      expect(loc.android.app_name).toBe(APP_NAME);
    }
  });

  it('uses the tagline from the brand constants', () => {
    expect(en.common.tagline).toBe(TAGLINE.en);
    expect(ar.common.tagline).toBe(TAGLINE.ar);
  });

  it('keeps store identifiers stable so existing users still get updates', () => {
    expect(appJson.expo.ios.bundleIdentifier).toBe(STABLE_IDS.bundleIdentifier);
    expect(appJson.expo.android.package).toBe(STABLE_IDS.androidPackage);
    expect(appJson.expo.scheme).toBe(STABLE_IDS.scheme);
  });
});
