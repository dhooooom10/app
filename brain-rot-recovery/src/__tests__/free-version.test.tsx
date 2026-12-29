import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { today } from '@/core/dates';
import { FREE_PLAYS_PER_DAY } from '@/core/monetization';
import { setEntitlement, useApp } from '@/state/store';
import { makeResult } from '@/test-utils/factories';
import { setupApp, tick } from '@/test-utils/render';

// The free version is switched on per build (EXPO_PUBLIC_PREMIUM_ENABLED); these tests switch it on.
jest.mock('@/core/entitlements', () => ({ ...jest.requireActual('@/core/entitlements'), PREMIUM_ENABLED: true }));

const iap = require('expo-iap');
const ads = require('react-native-google-mobile-ads');

jest.setTimeout(30_000);

/** Today's finished free games, as the store keeps them. */
function playedFreeToday(n: number) {
  const results = Array.from({ length: n }, () => makeResult({ localDate: today(), context: 'free' }));
  useApp.setState({ results });
}

describe('free version (owner decision, 2026-12-29)', () => {
  it('opens free games while free plays are left and says how many remain', async () => {
    setupApp({ lang: 'en' });
    playedFreeToday(1);
    await renderRouter('./src/app', { initialUrl: '/games' });
    await tick(300);
    expect(screen.getByTestId('games-free-left')).toHaveTextContent('2 free games left today');
  });

  it('after the third free game: the daily limit, with an ad, the full version or training; training itself is never limited', async () => {
    setupApp({ lang: 'en' });
    playedFreeToday(FREE_PLAYS_PER_DAY);
    await renderRouter('./src/app', { initialUrl: '/game/color-focus' });
    await tick(300);
    expect(screen.getByTestId('gate-limit')).toBeTruthy();
    expect(screen.getByText('Today’s free games are used up')).toBeTruthy();
    expect(screen.getByTestId('gate-watch-ad')).toBeTruthy();
    expect(screen.getByTestId('gate-get-full')).toBeTruthy();
    expect(screen.getByTestId('gate-training')).toBeTruthy();
  });

  it('a rewarded ad watched to the end adds exactly one game, and the game starts', async () => {
    setupApp({ lang: 'en' });
    playedFreeToday(FREE_PLAYS_PER_DAY);
    const shown: string[] = [];
    ads.RewardedAd.createForAdRequest.mockImplementation((_unit: string, request: { requestNonPersonalizedAdsOnly: boolean }) => {
      expect(request.requestNonPersonalizedAdsOnly).toBe(true);
      const on: Record<string, () => void> = {};
      return {
        loaded: true,
        load: jest.fn(),
        removeAllListeners: jest.fn(),
        addAdEventListener: jest.fn((type: string, fn: () => void) => {
          on[type] = fn;
          return jest.fn();
        }),
        show: jest.fn(async () => {
          shown.push('rewarded');
          on.rewarded_earned_reward?.();
          on.closed?.();
        }),
      };
    });
    await renderRouter('./src/app', { initialUrl: '/game/color-focus' });
    await tick(300);
    await fireEvent.press(screen.getByTestId('gate-watch-ad'));
    await tick(300);
    expect(shown).toEqual(['rewarded']);
    expect(useApp.getState().monetization.extra).toEqual({ date: today(), count: 1 });
    expect(screen.queryByTestId('gate-limit')).toBeNull();
    expect(screen.getByTestId('game-color-focus')).toBeTruthy();
    // Ads were set up for general audiences with parental guidance at most.
    expect(ads.default().setRequestConfiguration).toHaveBeenCalledWith(expect.objectContaining({ maxAdContentRating: 'PG' }));
  });

  it('the daily training opens even after the free games are used up', async () => {
    setupApp({ lang: 'en' });
    playedFreeToday(FREE_PLAYS_PER_DAY + 2);
    await renderRouter('./src/app', { initialUrl: '/game/color-focus?context=training' });
    await tick(300);
    expect(screen.queryByTestId('gate-limit')).toBeNull();
    expect(screen.getByTestId('game-color-focus')).toBeTruthy();
  });

  it('locks full-version games; the paywall shows store prices, renewal terms, restore, terms and privacy; buying opens everything', async () => {
    setupApp({ lang: 'en' });
    iap.fetchProducts.mockImplementation(({ type }: { type: string }) =>
      Promise.resolve(type === 'subs' ? [{ id: 'mindreset.pro.yearly', displayPrice: '$12.99' }] : [{ id: 'mindreset.pro.lifetime', displayPrice: '$24.99' }]),
    );
    await renderRouter('./src/app', { initialUrl: '/game/spot-difference' });
    await tick(300);
    expect(screen.getByTestId('gate-locked')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('gate-see-full'));
    await tick(300);
    expect(screen).toHavePathname('/premium');
    expect(screen.getByText('$12.99 a year')).toBeTruthy();
    expect(screen.getByText('$24.99 once')).toBeTruthy();
    expect(screen.getByTestId('premium-buy')).toHaveTextContent('Subscribe for $12.99 a year');
    expect(screen.getByTestId('premium-renewal')).toHaveTextContent(/renews automatically .* at least 24 hours/);
    expect(screen.getByTestId('premium-restore')).toBeTruthy();
    expect(screen.getByTestId('premium-terms')).toBeTruthy();
    expect(screen.getByTestId('premium-privacy')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('premium-lifetime'));
    expect(screen.getByTestId('premium-buy')).toHaveTextContent('Buy for $24.99');
    expect(screen.queryByTestId('premium-renewal')).toBeNull();

    await fireEvent.press(screen.getByTestId('premium-buy'));
    expect(iap.requestPurchase).toHaveBeenCalledWith(expect.objectContaining({ type: 'in-app' }));
    // The store reports the purchase: the app keeps it, finishes the transaction and opens the full version.
    const onPurchase = iap.purchaseUpdatedListener.mock.calls[0][0];
    const purchase = { productId: 'mindreset.pro.lifetime', purchaseState: 'purchased' };
    await onPurchase(purchase);
    await tick(200);
    expect(iap.finishTransaction).toHaveBeenCalledWith({ purchase, isConsumable: false });
    expect(useApp.getState().premiumActive).toBe(true);
    expect(useApp.getState().monetization.entitlement?.kind).toBe('lifetime');
    expect(screen.getByTestId('premium-active')).toBeTruthy();
  });

  it('with the full version: no limit, no locks, no count', async () => {
    setupApp({ lang: 'en' });
    playedFreeToday(FREE_PLAYS_PER_DAY + 5);
    setEntitlement({ kind: 'yearly', checkedAt: Date.now(), expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 300 });
    await renderRouter('./src/app', { initialUrl: '/game/spot-difference' });
    await tick(300);
    expect(screen.getByTestId('game-spot-difference')).toBeTruthy();
  });

  it('restore in Settings finds an earlier purchase on this store account', async () => {
    setupApp({ lang: 'en' });
    iap.getAvailablePurchases.mockResolvedValueOnce([
      { productId: 'mindreset.pro.yearly', purchaseState: 'purchased', expirationDateIOS: Date.now() + 86_400_000 * 200 },
    ]);
    await renderRouter('./src/app', { initialUrl: '/settings' });
    await tick(300);
    await fireEvent.press(screen.getByTestId('settings-restore'));
    await tick(300);
    expect(iap.restorePurchases).toHaveBeenCalled();
    expect(useApp.getState().monetization.entitlement?.kind).toBe('yearly');
    expect(screen.getByText('The full version is active again.')).toBeTruthy();
  });
});
