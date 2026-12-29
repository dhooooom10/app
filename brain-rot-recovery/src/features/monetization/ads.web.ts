/** The web build (checks and screenshots only) shows no ads. Native: ads.ts. */
export const adsAvailable = false;

export function initAds(): Promise<boolean> {
  return Promise.resolve(false);
}

export function adsStarted(): boolean {
  return false;
}

export function needsPrivacyOptions(): boolean {
  return false;
}

export function showPrivacyOptions(): Promise<void> {
  return Promise.resolve();
}

export function preloadInterstitial(): void {}

export function showInterstitial(): Promise<boolean> {
  return Promise.resolve(false);
}

export function preloadRewarded(): void {}

export function rewardedReady(): boolean {
  return false;
}

export function showRewarded(): Promise<boolean> {
  return Promise.resolve(false);
}
