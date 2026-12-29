import { CATALOG } from './catalog';
import type { GameId, PlayContext, ResultRecord } from './types';

/**
 * The free version and what lifts its limits (owner decisions, 2026-12-29):
 * - Daily training is always free and never counted. Free play (from the games list, the daily challenge or "play
 *   again") allows FREE_PLAYS_PER_DAY games a day, counted from the games finished today, so a game left halfway does
 *   not use one up. The count starts again at local midnight.
 * - A rewarded ad the person chooses to watch adds one game for today.
 * - Games marked premium in the catalog need the full version, in every context.
 * - A full-screen ad may follow every INTERSTITIAL_EVERY-th free game, when its result is left. Never during a game,
 *   never in training, warm-up or focus sessions, and never on the day the app was installed.
 * - The full version (yearly subscription or lifetime purchase) removes all of that.
 * Only free play and premium games change; scoring and levels do not.
 */
export const FREE_PLAYS_PER_DAY = 3;
export const INTERSTITIAL_EVERY = 3;
/** A yearly plan stays active this long past its known end, so a renewal not yet seen offline does not lock anyone out. */
export const RENEWAL_GRACE_MS = 3 * 24 * 60 * 60 * 1000;
/** When the end date is unknown (Android reports active plans, not dates), a yearly plan is trusted this long after the store last confirmed it. */
export const UNCONFIRMED_TRUST_MS = 35 * 24 * 60 * 60 * 1000;

export type PlanKind = 'yearly' | 'lifetime';

/** What the store last confirmed. Kept on the device so the full version works offline. */
export interface Entitlement {
  kind: PlanKind;
  /** When the store last confirmed it (ms). */
  checkedAt: number;
  /** End of the current yearly period when the store reports it (iOS), else null. Always null for lifetime. */
  expiresAt: number | null;
}

export interface MonetizationState {
  entitlement: Entitlement | null;
  /** Extra free games earned with rewarded ads, for one local day. */
  extra: { date: string; count: number };
}

export const EMPTY_MONETIZATION: MonetizationState = { entitlement: null, extra: { date: '', count: 0 } };

export function entitlementActive(e: Entitlement | null, now: number): boolean {
  if (!e) return false;
  if (e.kind === 'lifetime') return true;
  if (e.expiresAt !== null) return now < e.expiresAt + RENEWAL_GRACE_MS;
  return now < e.checkedAt + UNCONFIRMED_TRUST_MS;
}

/** Free games finished on a local day (training, warm-up and the check-in are not counted). */
export function freePlaysOn(results: readonly ResultRecord[], day: string): number {
  let n = 0;
  for (const r of results) if (r.context === 'free' && r.localDate === day) n++;
  return n;
}

export function extraPlaysOn(m: MonetizationState, day: string): number {
  return m.extra.date === day ? m.extra.count : 0;
}

export interface Allowance {
  limit: number;
  used: number;
  left: number;
}

export function allowance(results: readonly ResultRecord[], m: MonetizationState, day: string): Allowance {
  const limit = FREE_PLAYS_PER_DAY + extraPlaysOn(m, day);
  const used = freePlaysOn(results, day);
  return { limit, used, left: Math.max(0, limit - used) };
}

export type Gate = { ok: true } | { ok: false; reason: 'premium' | 'limit' };

export interface GateInput {
  gameId: GameId;
  context: PlayContext;
  /** The free version with limits is switched on for this build. */
  monetized: boolean;
  premium: boolean;
  results: readonly ResultRecord[];
  monetization: MonetizationState;
  day: string;
}

/** Whether a game may start now, and if not, why. */
export function gate(i: GateInput): Gate {
  if (!i.monetized || i.premium) return { ok: true };
  if (CATALOG[i.gameId].tier === 'premium') return { ok: false, reason: 'premium' };
  if (i.context !== 'free') return { ok: true };
  return allowance(i.results, i.monetization, i.day).left > 0 ? { ok: true } : { ok: false, reason: 'limit' };
}

export interface InterstitialInput {
  monetized: boolean;
  premium: boolean;
  context: PlayContext;
  /** Free games finished today, including the one whose result is being left. */
  freePlaysToday: number;
  /** Local day the app was installed (first onboarding), or null if unknown. */
  installDay: string | null;
  day: string;
}

export function shouldShowInterstitial(i: InterstitialInput): boolean {
  if (!i.monetized || i.premium || i.context !== 'free') return false;
  if (i.installDay === null || i.day <= i.installDay) return false;
  return i.freePlaysToday > 0 && i.freePlaysToday % INTERSTITIAL_EVERY === 0;
}

/** Ads (full-screen or rewarded) are only for the free version. */
export function adsAllowed(monetized: boolean, premium: boolean): boolean {
  return monetized && !premium;
}

export function addExtraPlay(m: MonetizationState, day: string): MonetizationState {
  return { ...m, extra: { date: day, count: extraPlaysOn(m, day) + 1 } };
}
