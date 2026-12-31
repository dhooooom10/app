import {
  deepLinkToSubscriptions,
  ErrorCode,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  restorePurchases,
  type ExpoPurchaseError,
  type Purchase,
} from 'expo-iap';
import { Platform } from 'react-native';

import { ANDROID_PACKAGE, kindOf, PRODUCT_IDS, type BuyResult, type Offer, type Owned } from './products';

/**
 * App Store and Google Play purchases through expo-iap (StoreKit 2 / Play Billing). There is no server: what the
 * store reports on the device is what counts, and it is checked again at every launch. Web: iap.web.ts.
 */
export const iapAvailable = true;

let connected: Promise<boolean> | null = null;
let onOwned: (owned: Owned) => void = () => {};
const waiting = new Map<string, (r: BuyResult) => void>();

/**
 * Whether a purchase the store reports gives the full version now. Not yet: a payment still pending (cash at a shop,
 * Ask to Buy). No longer: a Google Play subscription suspended because the payment failed (Google: do not grant
 * access), or an Apple purchase that was refunded. Android also reports a state it cannot name ('unknown'), which
 * does not count; Apple's current entitlements are only ever paid ones.
 */
export function grantsAccess(p: Purchase): boolean {
  if (p.purchaseState === 'pending') return false;
  if ('isSuspendedAndroid' in p && p.isSuspendedAndroid === true) return false;
  if ('revocationDateIOS' in p && typeof p.revocationDateIOS === 'number') return false;
  if (Platform.OS === 'android') return p.purchaseState === 'purchased';
  return true;
}

function toOwned(p: Purchase): Owned | null {
  const kind = kindOf(p.productId);
  if (!kind || !grantsAccess(p)) return null;
  const expires = 'expirationDateIOS' in p ? p.expirationDateIOS : null;
  return { kind, expiresAt: kind === 'yearly' && typeof expires === 'number' ? expires : null };
}

function settle(productId: string | null | undefined, r: BuyResult): void {
  if (productId && waiting.has(productId)) {
    waiting.get(productId)!(r);
    waiting.delete(productId);
    return;
  }
  // An error without a product: settle whatever is waiting.
  if (!productId) {
    for (const done of waiting.values()) done(r);
    waiting.clear();
  }
}

/** Connects to the store once. Purchases that complete later (Ask to Buy, pending payments, a renewal) also arrive here. */
export function connect(handler: (owned: Owned) => void): Promise<boolean> {
  onOwned = handler;
  if (!connected) {
    connected = initConnection()
      .then(() => {
        purchaseUpdatedListener(async (p: Purchase) => {
          if (!kindOf(p.productId)) return;
          if (p.purchaseState === 'pending') return settle(p.productId, 'pending');
          const owned = toOwned(p);
          if (!owned) return;
          onOwned(owned);
          // Unfinished purchases are refunded by Google after 3 days and replayed by Apple at every launch.
          await finishTransaction({ purchase: p, isConsumable: false }).catch(() => {});
          settle(p.productId, 'purchased');
        });
        purchaseErrorListener((e: ExpoPurchaseError) => {
          settle(e.productId, e.code === ErrorCode.UserCancelled ? 'cancelled' : e.code === ErrorCode.Pending ? 'pending' : 'error');
        });
        return true;
      })
      .catch(() => {
        connected = null;
        return false;
      });
  }
  return connected;
}

export async function loadOffers(): Promise<Offer[]> {
  if (!(await connected)) return [];
  const [subs, items] = await Promise.all([
    fetchProducts({ skus: [PRODUCT_IDS.yearly], type: 'subs' }).catch(() => []),
    fetchProducts({ skus: [PRODUCT_IDS.lifetime], type: 'in-app' }).catch(() => []),
  ]);
  const offers: Offer[] = [];
  for (const p of [...(subs ?? []), ...(items ?? [])]) {
    const kind = kindOf(p.id);
    if (!kind) continue;
    const androidOffers = 'subscriptionOffers' in p && Array.isArray(p.subscriptionOffers) ? p.subscriptionOffers : [];
    const base = androidOffers.find((o) => o.offerTokenAndroid);
    offers.push({ kind, productId: p.id, price: base?.displayPrice ?? p.displayPrice, offerToken: base?.offerTokenAndroid ?? null });
  }
  return offers;
}

/** Plans the store says this person owns now (active subscriptions and the lifetime purchase). */
export async function ownedPlans(): Promise<Owned[] | null> {
  if (!(await connected)) return null;
  try {
    const purchases = await getAvailablePurchases({ onlyIncludeActiveItemsIOS: true });
    // A paid Google Play purchase that was never acknowledged (the app closed before it could) is refunded by Google
    // after 3 days: acknowledge it now.
    for (const p of purchases) {
      if ('isAcknowledgedAndroid' in p && p.isAcknowledgedAndroid === false && grantsAccess(p) && kindOf(p.productId)) {
        await finishTransaction({ purchase: p, isConsumable: false }).catch(() => {});
      }
    }
    return purchases.map(toOwned).filter((o): o is Owned => o !== null);
  } catch {
    return null;
  }
}

export async function buy(offer: Offer): Promise<BuyResult> {
  if (!(await connected)) return 'unavailable';
  const result = new Promise<BuyResult>((resolve) => waiting.set(offer.productId, resolve));
  try {
    if (offer.kind === 'yearly') {
      await requestPurchase({
        type: 'subs',
        request: {
          apple: { sku: offer.productId },
          google: { skus: [offer.productId], subscriptionOffers: offer.offerToken ? [{ sku: offer.productId, offerToken: offer.offerToken }] : [] },
        },
      });
    } else {
      await requestPurchase({ type: 'in-app', request: { apple: { sku: offer.productId }, google: { skus: [offer.productId] } } });
    }
  } catch {
    settle(offer.productId, 'error');
  }
  return result;
}

/** Asks the store for earlier purchases (new phone, reinstall), then reads what is owned. */
export async function restore(): Promise<Owned[] | null> {
  if (!(await connected)) return null;
  await restorePurchases().catch(() => {});
  return ownedPlans();
}

export async function manageSubscriptions(): Promise<void> {
  await deepLinkToSubscriptions(Platform.OS === 'android' ? { skuAndroid: PRODUCT_IDS.yearly, packageNameAndroid: ANDROID_PACKAGE } : {}).catch(() => {});
}
