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

  it('has development, preview and production profiles, and purchases are off in every one', () => {
    expect(Object.keys(build).sort()).toEqual(['development', 'preview', 'production']);
    expect(build.development.developmentClient).toBe(true);
    for (const profile of Object.values(build)) expect(profile.env?.EXPO_PUBLIC_PREMIUM_ENABLED).toBe('false');
  });

  it('sets no sync server or other public variables in any build', () => {
    for (const profile of Object.values(build)) {
      expect(Object.keys(profile.env ?? {})).toEqual(['EXPO_PUBLIC_PREMIUM_ENABLED']);
    }
  });

  it('sends Android submissions to internal testing as a draft, never straight to the public', () => {
    expect(easJson.submit.production.android).toEqual({ track: 'internal', releaseStatus: 'draft' });
  });

  it('blocks permissions the app does not need, including the advertising ID', () => {
    for (const p of [
      'com.google.android.gms.permission.AD_ID',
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

  it('declares no tracking and no collected data to Apple, and the SQLite file and disk APIs', () => {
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
