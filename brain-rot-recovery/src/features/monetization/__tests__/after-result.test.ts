import { addDays, today } from '@/core/dates';
import { afterResult, onFreeGameStart } from '@/features/monetization';
import { setEntitlement, updateProfile, useApp } from '@/state/store';
import { makeResult } from '@/test-utils/factories';
import { setupApp } from '@/test-utils/render';

jest.mock('@/core/entitlements', () => ({ ...jest.requireActual('@/core/entitlements'), PREMIUM_ENABLED: true }));

const ads = require('react-native-google-mobile-ads');

/** A loaded full-screen ad that records each time it is shown. */
function loadedInterstitial(shown: string[]) {
  ads.InterstitialAd.createForAdRequest.mockImplementation((_unit: string, request: { requestNonPersonalizedAdsOnly: boolean }) => {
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
        shown.push('interstitial');
        on.closed?.();
      }),
    };
  });
}

function setup(freeToday: number, installedDaysAgo: number) {
  setupApp({ lang: 'en' });
  updateProfile({ createdAt: new Date(`${addDays(today(), -installedDaysAgo)}T09:00:00`).getTime() });
  useApp.setState({ results: Array.from({ length: freeToday }, () => makeResult({ localDate: today(), context: 'free' })) });
}

async function leave(context: 'free' | 'training') {
  const go = jest.fn();
  await afterResult(context, go);
  expect(go).toHaveBeenCalledTimes(1);
}

describe('full-screen ad after a result', () => {
  it('shows after the third free game, from the day after install, then continues', async () => {
    const shown: string[] = [];
    loadedInterstitial(shown);
    setup(2, 1);
    onFreeGameStart('free'); // the third game starts: its ad loads in the background
    await new Promise((r) => setImmediate(r));
    useApp.setState((s) => ({ results: [...s.results, makeResult({ localDate: today(), context: 'free' })] }));
    await leave('free');
    expect(shown).toEqual(['interstitial']);
  });

  it('never after training, never on the install day, never with the full version, and not after the first or second game', async () => {
    const shown: string[] = [];
    loadedInterstitial(shown);
    // An ad is ready throughout, so only the rules decide.
    require('../ads').preloadInterstitial();
    setup(3, 1);
    await leave('training');
    setup(3, 0);
    await leave('free');
    setup(1, 3);
    await leave('free');
    setup(3, 3);
    setEntitlement({ kind: 'lifetime', checkedAt: Date.now(), expiresAt: null });
    await leave('free');
    expect(shown).toEqual([]);
    // The same ready ad does show once the rules allow it.
    setup(3, 3);
    await leave('free');
    expect(shown).toEqual(['interstitial']);
  });
});
