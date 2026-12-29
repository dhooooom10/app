import { toLocalDate } from '@/core/dates';
import { PREMIUM_ENABLED } from '@/core/entitlements';
import { adsAllowed, freePlaysOn, INTERSTITIAL_EVERY, shouldShowInterstitial } from '@/core/monetization';
import type { PlayContext } from '@/core/types';
import { grantExtraPlay, refreshPremium, setEntitlement, useApp } from '@/state/store';

import * as ads from './ads';
import * as iap from './iap';
import type { BuyResult, Offer, Owned } from './products';

export type { BuyResult, Offer } from './products';
export { PRODUCT_IDS } from './products';
export const purchasesAvailable = iap.iapAvailable;
export const rewardedAdsAvailable = ads.adsAvailable;

/** How often the store is asked again while the app is open (it is always asked at launch). */
const RECHECK_MS = 12 * 60 * 60 * 1000;
let lastCheck = 0;

function installDay(): string | null {
  const created = useApp.getState().profile.createdAt;
  return created > 0 ? toLocalDate(created) : null;
}

function isFree(): boolean {
  return adsAllowed(PREMIUM_ENABLED, useApp.getState().premiumActive);
}

/** Keeps the best plan the store reports. A store that cannot be reached changes nothing. */
function applyOwned(list: Owned[] | null, now = Date.now()): void {
  if (list === null) return;
  lastCheck = now;
  const best = list.find((o) => o.kind === 'lifetime') ?? list.find((o) => o.kind === 'yearly') ?? null;
  setEntitlement(best ? { kind: best.kind, checkedAt: now, expiresAt: best.expiresAt } : null);
}

function onOwned(owned: Owned): void {
  const current = useApp.getState().monetization.entitlement;
  if (current?.kind === 'lifetime' && owned.kind === 'yearly') return;
  setEntitlement({ kind: owned.kind, checkedAt: Date.now(), expiresAt: owned.expiresAt });
}

/**
 * Runs once at launch, when the free version is switched on for the build: confirms purchases with the store, and,
 * from the day after install, prepares ads (Google's consent form shows here where the law requires it). On the
 * install day nothing ad-related starts unless the person asks for a rewarded ad.
 */
export function startMonetization(): void {
  if (!PREMIUM_ENABLED) return;
  refreshPremium();
  iap
    .connect(onOwned)
    .then((ok) => (ok ? iap.ownedPlans() : null))
    .then((owned) => applyOwned(owned))
    .catch(() => {});
  const day = toLocalDate(Date.now());
  const installed = installDay();
  if (isFree() && useApp.getState().profile.onboarded && installed !== null && day > installed) void ads.initAds();
}

/** When the app comes back to the foreground: a plan may have ended, or been bought on another device. */
export function monetizationOnActive(now = Date.now()): void {
  if (!PREMIUM_ENABLED) return;
  refreshPremium(now);
  if (now - lastCheck > RECHECK_MS) void iap.ownedPlans().then((owned) => applyOwned(owned, now));
}

// Each call connects first (once), so the paywall works even if it opens before launch has finished connecting.
export async function loadOffers(): Promise<Offer[]> {
  await iap.connect(onOwned);
  return iap.loadOffers();
}

export async function buyOffer(offer: Offer): Promise<BuyResult> {
  await iap.connect(onOwned);
  return iap.buy(offer);
}

/** Returns true when a purchase was found and the full version is active, null when the store could not be asked. */
export async function restorePurchases(): Promise<boolean | null> {
  await iap.connect(onOwned);
  const owned = await iap.restore();
  if (owned === null) return null;
  applyOwned(owned);
  return useApp.getState().premiumActive;
}

export function manageSubscriptions(): Promise<void> {
  return iap.manageSubscriptions();
}

// ── Ads ────────────────────────────────────────────────────────────────

/** A free game is starting: if its result will be followed by a full-screen ad, start loading that ad now. */
export function onFreeGameStart(context: PlayContext): void {
  if (context !== 'free' || !isFree()) return;
  const day = toLocalDate(Date.now());
  const next = freePlaysOn(useApp.getState().results, day) + 1;
  if (next % INTERSTITIAL_EVERY === 0 && installDay() !== null && day > installDay()!) void ads.initAds().then((ok) => ok && ads.preloadInterstitial());
}

/** Leaving a result: shows the full-screen ad when this was the third free game (core/monetization), then continues. */
export async function afterResult(context: PlayContext, go: () => void): Promise<void> {
  const state = useApp.getState();
  const day = toLocalDate(Date.now());
  const show = shouldShowInterstitial({
    monetized: PREMIUM_ENABLED,
    premium: state.premiumActive,
    context,
    freePlaysToday: freePlaysOn(state.results, day),
    installDay: installDay(),
    day,
  });
  if (show) await ads.showInterstitial();
  go();
}

/** The daily-limit screen opened: get a rewarded ad ready if ads have already started (no consent form here). */
export function prepareRewarded(): void {
  if (isFree() && ads.adsStarted()) ads.preloadRewarded();
}

export type RewardResult = 'earned' | 'closed' | 'unavailable';

/** The person asked to watch an ad for one more game. Waits briefly for the ad to load, then grants the game if earned. */
export async function watchRewarded(timeoutMs = 10_000): Promise<RewardResult> {
  if (!isFree() || !ads.adsAvailable) return 'unavailable';
  if (!(await ads.initAds())) return 'unavailable';
  ads.preloadRewarded();
  const started = Date.now();
  while (!ads.rewardedReady()) {
    if (Date.now() - started > timeoutMs) return 'unavailable';
    await new Promise((r) => setTimeout(r, 250));
  }
  const earned = await ads.showRewarded();
  if (!earned) return 'closed';
  grantExtraPlay(toLocalDate(Date.now()));
  return 'earned';
}

export const adPrivacyChoices = { needed: ads.needsPrivacyOptions, open: ads.showPrivacyOptions };
