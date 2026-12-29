import appJson from '../../app.json';
import easJson from '../../eas.json';
import pkg from '../../package.json';

// Release settings that must not drift before or after 1.0.0 ships.
const expo = appJson.expo;
const build = easJson.build as Record<string, { env?: Record<string, string>; autoIncrement?: boolean; developmentClient?: boolean }>;

describe('release configuration', () => {
  it('ships version 1.0.0 with build numbers managed by EAS', () => {
    expect(expo.version).toBe('1.0.0');
    expect(easJson.cli.appVersionSource).toBe('remote');
    expect(build.production.autoIncrement).toBe(true);
  });

  it('has development, preview and production profiles, and the free version with purchases and ads is on in every one (owner decision, 2026-12-29)', () => {
    expect(Object.keys(build).sort()).toEqual(['development', 'preview', 'production']);
    expect(build.development.developmentClient).toBe(true);
    for (const profile of Object.values(build)) expect(profile.env?.EXPO_PUBLIC_PREMIUM_ENABLED).toBe('true');
  });

  it('sets no sync server or other public variables in any build; ad unit IDs are the only other public values allowed', () => {
    const allowed = [
      'EXPO_PUBLIC_PREMIUM_ENABLED',
      'EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS',
      'EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID',
      'EXPO_PUBLIC_ADMOB_REWARDED_IOS',
      'EXPO_PUBLIC_ADMOB_REWARDED_ANDROID',
    ];
    for (const profile of Object.values(build)) {
      for (const key of Object.keys(profile.env ?? {})) expect(allowed).toContain(key);
    }
  });

  it("configures AdMob with app IDs in the right format, measurement held until consent, and Google's SKAdNetwork ID", () => {
    const entry = (expo.plugins as unknown[]).find((p) => Array.isArray(p) && p[0] === 'react-native-google-mobile-ads') as [string, Record<string, unknown>];
    const o = entry[1];
    expect(o.androidAppId).toMatch(/^ca-app-pub-\d{16}~\d{10}$/);
    expect(o.iosAppId).toMatch(/^ca-app-pub-\d{16}~\d{10}$/);
    expect(o.delayAppMeasurementInit).toBe(true);
    expect(o.skAdNetworkItems).toContain('cstr6suwn9.skadnetwork');
    // Non-personalized ads only: no tracking permission prompt on iPhone.
    expect(o.userTrackingUsageDescription).toBeUndefined();
    expect('NSUserTrackingUsageDescription' in (expo.ios.infoPlist ?? {})).toBe(false);
    // Purchases on Android always go through Google Play, whatever device is connected during a build.
    const iap = (expo.plugins as unknown[]).find((p) => Array.isArray(p) && p[0] === 'expo-iap') as [string, { android: { store: string } }];
    expect(iap[1].android.store).toBe('play');
  });

  it('sends Android submissions to internal testing as a draft, never straight to the public', () => {
    expect(easJson.submit.production.android).toEqual({ track: 'internal', releaseStatus: 'draft' });
  });

  it('blocks permissions the app does not need, including the advertising ID (ads are non-personalized)', () => {
    for (const p of [
      'com.google.android.gms.permission.AD_ID',
      // Android's ad services: the advertising ID and interest topics, used for personalized ads.
      'android.permission.ACCESS_ADSERVICES_AD_ID',
      'android.permission.ACCESS_ADSERVICES_TOPICS',
      'android.permission.CAMERA',
      'android.permission.RECORD_AUDIO',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ]) {
      expect(expo.android.blockedPermissions).toContain(p);
    }
    expect(expo.android.permissions).toEqual([]);
  });

  it("declares no tracking and no data collected by the app's own code (the ads SDK ships its own privacy manifest), and the SQLite file and disk APIs", () => {
    const pm = expo.ios.privacyManifests;
    expect(pm.NSPrivacyTracking).toBe(false);
    expect(pm.NSPrivacyTrackingDomains).toEqual([]);
    expect(pm.NSPrivacyCollectedDataTypes).toEqual([]);
    expect(pm.NSPrivacyAccessedAPITypes.map((t) => [t.NSPrivacyAccessedAPIType, t.NSPrivacyAccessedAPITypeReasons])).toEqual([
      ['NSPrivacyAccessedAPICategoryFileTimestamp', ['C617.1']],
      ['NSPrivacyAccessedAPICategoryDiskSpace', ['E174.1']],
    ]);
    expect(expo.ios.config.usesNonExemptEncryption).toBe(false);
  });

  it('has no over-the-air updates in 1.0, as the owner decided', () => {
    const deps = { ...pkg.dependencies, ...pkg.devDependencies } as Record<string, string>;
    expect(deps['expo-updates']).toBeUndefined();
    expect('updates' in expo).toBe(false);
    expect('runtimeVersion' in expo).toBe(false);
  });

  it('ships 1.0 for iPhone only, as the owner decided', () => {
    expect(expo.ios.supportsTablet).toBe(false);
  });
});
