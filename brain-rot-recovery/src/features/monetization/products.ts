import type { PlanKind } from '@/core/monetization';

/**
 * Store product IDs. Create them with these exact IDs (owner step, release/LAUNCH-PLAN):
 * - App Store Connect: an auto-renewable subscription `mindreset.pro.yearly` (1 year, US$12.99) in a group
 *   "MIND RESET", and a non-consumable `mindreset.pro.lifetime` (US$24.99).
 * - Google Play Console: a subscription `mindreset.pro.yearly` with one auto-renewing base plan of 1 year
 *   (US$12.99), and a one-time product `mindreset.pro.lifetime` (US$24.99).
 * Prices are set in the stores, in each country's currency; the app only shows what the store returns.
 */
export const PRODUCT_IDS: Record<PlanKind, string> = {
  yearly: 'mindreset.pro.yearly',
  lifetime: 'mindreset.pro.lifetime',
};

export const ANDROID_PACKAGE = 'com.brainrotrecovery.app';

export function kindOf(productId: string): PlanKind | null {
  if (productId === PRODUCT_IDS.yearly) return 'yearly';
  if (productId === PRODUCT_IDS.lifetime) return 'lifetime';
  return null;
}

/** One plan the store can sell now, at the store's price for this person. */
export interface Offer {
  kind: PlanKind;
  productId: string;
  /** Localised price from the store, e.g. "US$12.99" or "49.99 ر.س". */
  price: string;
  /** Google Play needs the base plan's offer token to buy a subscription. */
  offerToken: string | null;
}

/** A plan the store says this person owns. */
export interface Owned {
  kind: PlanKind;
  /** End of the current yearly period when the store reports it, else null. */
  expiresAt: number | null;
}

export type BuyResult = 'purchased' | 'pending' | 'cancelled' | 'unavailable' | 'error';
