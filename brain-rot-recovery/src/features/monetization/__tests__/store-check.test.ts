import { PRODUCT_IDS } from '../products';

// The free version is switched on per build (EXPO_PUBLIC_PREMIUM_ENABLED); these tests switch it on.
jest.mock('@/core/entitlements', () => ({ ...jest.requireActual('@/core/entitlements'), PREMIUM_ENABLED: true }));

const iap = jest.requireMock('expo-iap') as { initConnection: jest.Mock; getAvailablePurchases: jest.Mock };
const DAY = 24 * 60 * 60 * 1000;
const flush = () => new Promise((r) => setTimeout(r, 0));

type Store = typeof import('@/state/store');
let mod: typeof import('../index');
let useApp: Store['useApp'];
let setEntitlement: Store['setEntitlement'];

/** A fresh app, as at a new launch: the purchase module connects to the store once per launch. */
beforeEach(() => {
  iap.initConnection.mockImplementation(() => Promise.resolve(true));
  jest.isolateModules(() => {
    const store = require('@/state/store') as Store;
    const { openNodeDriver } = require('@/test-utils/nodeDriver') as typeof import('@/test-utils/nodeDriver');
    store.resetStoreForTests();
    store.initApp(openNodeDriver(), { language: 'en' });
    store.updateProfile({ ageGroup: 'adult', onboarded: true });
    ({ useApp, setEntitlement } = store);
    mod = require('../index');
  });
});

describe('checking purchases with the store at launch', () => {
  it('a subscription that ended (or a refund) closes the full version once the store confirms nothing is owned', async () => {
    setEntitlement({ kind: 'yearly', checkedAt: Date.now(), expiresAt: null });
    expect(useApp.getState().premiumActive).toBe(true);
    iap.getAvailablePurchases.mockResolvedValueOnce([]);
    mod.startMonetization();
    await flush();
    await flush();
    expect(useApp.getState().premiumActive).toBe(false);
    expect(useApp.getState().monetization.entitlement).toBeNull();
  });

  it('no internet: the store cannot be reached, so the full version stays as last confirmed', async () => {
    setEntitlement({ kind: 'lifetime', checkedAt: Date.now() - 400 * DAY, expiresAt: null });
    iap.initConnection.mockImplementation(() => Promise.reject(new Error('offline')));
    mod.startMonetization();
    await flush();
    await flush();
    expect(useApp.getState().premiumActive).toBe(true);
  });

  it('a purchase made on another phone with the same store account is found at launch', async () => {
    expect(useApp.getState().premiumActive).toBe(false);
    iap.getAvailablePurchases.mockResolvedValueOnce([{ platform: 'ios', productId: PRODUCT_IDS.lifetime, purchaseState: 'purchased' }]);
    mod.startMonetization();
    await flush();
    await flush();
    expect(useApp.getState().premiumActive).toBe(true);
  });

  it('a yearly plan with a known end date stays open offline until 3 days after that date, then closes', async () => {
    const end = Date.now() + 10 * DAY;
    setEntitlement({ kind: 'yearly', checkedAt: Date.now(), expiresAt: end });
    iap.initConnection.mockImplementation(() => Promise.reject(new Error('offline')));
    mod.monetizationOnActive(end + 2 * DAY);
    expect(useApp.getState().premiumActive).toBe(true);
    mod.monetizationOnActive(end + 4 * DAY);
    expect(useApp.getState().premiumActive).toBe(false);
  });
});
