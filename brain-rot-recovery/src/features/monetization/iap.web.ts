import type { BuyResult, Offer, Owned } from './products';

/**
 * The web build is for checks and screenshots only and has no store: nothing can be bought or restored here.
 * The paywall still shows, with the example prices below, so its layout can be reviewed.
 */
export const iapAvailable = false;

export function connect(_handler: (owned: Owned) => void): Promise<boolean> {
  return Promise.resolve(false);
}

export function loadOffers(): Promise<Offer[]> {
  return Promise.resolve([
    { kind: 'yearly', productId: 'mindreset.pro.yearly', price: 'US$12.99', offerToken: null },
    { kind: 'lifetime', productId: 'mindreset.pro.lifetime', price: 'US$24.99', offerToken: null },
  ]);
}

export function ownedPlans(): Promise<Owned[] | null> {
  return Promise.resolve(null);
}

export function buy(_offer: Offer): Promise<BuyResult> {
  return Promise.resolve('unavailable');
}

export function restore(): Promise<Owned[] | null> {
  return Promise.resolve(null);
}

export function manageSubscriptions(): Promise<void> {
  return Promise.resolve();
}
