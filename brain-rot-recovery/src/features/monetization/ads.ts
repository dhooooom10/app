import { Platform } from 'react-native';
import mobileAds, {
  AdEventType,
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
  InterstitialAd,
  MaxAdContentRating,
  RewardedAd,
  RewardedAdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';

/**
 * Google AdMob for the free version (owner decision, 2026-12-29):
 * - Non-personalized ads only: every request sets requestNonPersonalizedAdsOnly, the app never asks for tracking
 *   permission and never reads the advertising identifier for targeting.
 * - Google's consent form (UMP) appears where the law requires it (EEA, UK, Switzerland) before any ad is requested,
 *   and can be reopened from Settings.
 * - Ads suitable for general audiences with parental guidance at most (PG), as the app is for 13 and over.
 * Ad unit IDs come from EXPO_PUBLIC_ADMOB_* (public by design, not secrets). Development builds use Google's test
 * units; a release build without the IDs shows no ads at all rather than test ads. Web: ads.web.ts.
 */
export const adsAvailable = true;

const REQUEST = { requestNonPersonalizedAdsOnly: true } as const;

function unit(kind: 'interstitial' | 'rewarded'): string | null {
  if (__DEV__) return kind === 'interstitial' ? TestIds.INTERSTITIAL : TestIds.REWARDED;
  const id =
    kind === 'interstitial'
      ? Platform.select({ ios: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS, android: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID })
      : Platform.select({ ios: process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS, android: process.env.EXPO_PUBLIC_ADMOB_REWARDED_ANDROID });
  return id ? id : null;
}

let ready: Promise<boolean> | null = null;
let started = false;
let privacyOptionsRequired = false;
let interstitial: InterstitialAd | null = null;
let rewarded: RewardedAd | null = null;

/** Gathers consent where required, then starts the SDK. Resolves false when ads may not be requested. */
export function initAds(): Promise<boolean> {
  if (!ready) {
    ready = (async () => {
      try {
        const consent = await AdsConsent.gatherConsent();
        privacyOptionsRequired = consent.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
        if (!consent.canRequestAds) return false;
        await mobileAds().setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.PG, tagForChildDirectedTreatment: false });
        await mobileAds().initialize();
        started = true;
        return true;
      } catch {
        ready = null;
        return false;
      }
    })();
  }
  return ready;
}

/** Ads have started (consent already settled): loading one now shows no form. */
export function adsStarted(): boolean {
  return started;
}

/** Settings shows "Ad privacy choices" only where Google's consent form must stay reachable. */
export function needsPrivacyOptions(): boolean {
  return privacyOptionsRequired;
}

export async function showPrivacyOptions(): Promise<void> {
  await AdsConsent.showPrivacyOptionsForm().catch(() => {});
}

/** Loads the next full-screen ad in the background, so leaving a result never waits on the network. */
export function preloadInterstitial(): void {
  const id = unit('interstitial');
  if (!id || interstitial) return;
  const ad = InterstitialAd.createForAdRequest(id, REQUEST);
  ad.addAdEventListener(AdEventType.ERROR, () => {
    ad.removeAllListeners();
    if (interstitial === ad) interstitial = null;
  });
  interstitial = ad;
  ad.load();
}

/** Shows the loaded full-screen ad and resolves when it closes. Resolves false at once if none is ready. */
export function showInterstitial(): Promise<boolean> {
  const ad = interstitial;
  if (!ad || !ad.loaded) return Promise.resolve(false);
  interstitial = null;
  return new Promise((resolve) => {
    const done = (shown: boolean) => {
      ad.removeAllListeners();
      resolve(shown);
    };
    ad.addAdEventListener(AdEventType.CLOSED, () => done(true));
    ad.addAdEventListener(AdEventType.ERROR, () => done(false));
    ad.show().catch(() => done(false));
  });
}

export function preloadRewarded(): void {
  const id = unit('rewarded');
  if (!id || rewarded) return;
  const ad = RewardedAd.createForAdRequest(id, REQUEST);
  ad.addAdEventListener(AdEventType.ERROR, () => {
    ad.removeAllListeners();
    if (rewarded === ad) rewarded = null;
  });
  rewarded = ad;
  ad.load();
}

export function rewardedReady(): boolean {
  return !!rewarded?.loaded;
}

/** Shows the rewarded ad the person asked for. Resolves true only if they watched it to the reward. */
export function showRewarded(): Promise<boolean> {
  const ad = rewarded;
  if (!ad || !ad.loaded) return Promise.resolve(false);
  rewarded = null;
  return new Promise((resolve) => {
    let earned = false;
    const done = () => {
      ad.removeAllListeners();
      resolve(earned);
    };
    ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
      earned = true;
    });
    ad.addAdEventListener(AdEventType.CLOSED, done);
    ad.addAdEventListener(AdEventType.ERROR, done);
    ad.show().catch(done);
  });
}
