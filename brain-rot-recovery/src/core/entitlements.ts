import { ALL_GAMES, CATALOG } from './catalog';
import type { GameId } from './types';

/**
 * Freemium gating. Subscriptions are intentionally NOT active in this release
 * (they come after the core experience is complete and tested). While
 * `premiumEnabled` is false every game is available to everyone.
 */
export interface Entitlements {
  premiumEnabled: boolean;
  premiumActive: boolean;
}

export function isUnlocked(gameId: GameId, e: Entitlements): boolean {
  if (!e.premiumEnabled) return true;
  return CATALOG[gameId].tier === 'free' || e.premiumActive;
}

export function availableGames(e: Entitlements): GameId[] {
  return ALL_GAMES.filter((g) => isUnlocked(g.id, e)).map((g) => g.id);
}

export const PREMIUM_ENABLED = process.env.EXPO_PUBLIC_PREMIUM_ENABLED === 'true';
