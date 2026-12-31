import { Platform } from 'react-native';

import { PRODUCT_IDS } from '../products';

type P = Record<string, unknown>;
const iap = jest.requireMock('expo-iap') as { getAvailablePurchases: jest.Mock; finishTransaction: jest.Mock };

const android = (over: P): P => ({ platform: 'android', productId: PRODUCT_IDS.lifetime, purchaseState: 'purchased', isAcknowledgedAndroid: true, ...over });
const ios = (over: P): P => ({ platform: 'ios', productId: PRODUCT_IDS.yearly, purchaseState: 'purchased', expirationDateIOS: 2_000_000_000_000, ...over });

async function owned(os: 'ios' | 'android', purchases: P[]) {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
  let mod!: typeof import('../iap');
  jest.isolateModules(() => {
    mod = require('../iap');
  });
  iap.getAvailablePurchases.mockResolvedValueOnce(purchases);
  await mod.connect(() => {});
  return mod.ownedPlans();
}

const realOS = Platform.OS;
afterEach(() => {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => realOS });
  iap.finishTransaction.mockClear();
});

describe('which store purchases open the full version', () => {
  it('a paid purchase does, on both stores', async () => {
    expect(await owned('android', [android({})])).toEqual([{ kind: 'lifetime', expiresAt: null }]);
    expect(await owned('ios', [ios({})])).toEqual([{ kind: 'yearly', expiresAt: 2_000_000_000_000 }]);
  });

  it('a payment still pending does not', async () => {
    expect(await owned('android', [android({ purchaseState: 'pending' })])).toEqual([]);
    expect(await owned('ios', [ios({ purchaseState: 'pending' })])).toEqual([]);
  });

  it('a Google Play subscription suspended after a failed payment does not', async () => {
    expect(await owned('android', [android({ productId: PRODUCT_IDS.yearly, isSuspendedAndroid: true })])).toEqual([]);
  });

  it('an Android purchase in a state the store cannot name does not', async () => {
    expect(await owned('android', [android({ purchaseState: 'unknown' })])).toEqual([]);
  });

  it('a refunded Apple purchase does not', async () => {
    expect(await owned('ios', [ios({ productId: PRODUCT_IDS.lifetime, revocationDateIOS: 1_700_000_000_000 })])).toEqual([]);
  });

  it('products of other apps are ignored', async () => {
    expect(await owned('android', [android({ productId: 'something.else' })])).toEqual([]);
  });
});

describe('Google Play acknowledgement', () => {
  it('a paid purchase never acknowledged is acknowledged at the next check, so Google does not refund it', async () => {
    const p = android({ isAcknowledgedAndroid: false });
    await owned('android', [p]);
    expect(iap.finishTransaction).toHaveBeenCalledWith({ purchase: p, isConsumable: false });
  });

  it('pending or already acknowledged purchases are left alone', async () => {
    await owned('android', [android({ isAcknowledgedAndroid: false, purchaseState: 'pending' }), android({})]);
    expect(iap.finishTransaction).not.toHaveBeenCalled();
  });
});
