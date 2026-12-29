import { ALL_GAMES, CATALOG } from '../catalog';
import {
  addExtraPlay,
  allowance,
  EMPTY_MONETIZATION,
  entitlementActive,
  FREE_PLAYS_PER_DAY,
  freePlaysOn,
  gate,
  RENEWAL_GRACE_MS,
  shouldShowInterstitial,
  UNCONFIRMED_TRUST_MS,
  type GateInput,
} from '../monetization';
import { makeResult } from '@/test-utils/factories';

const DAY = '2026-12-29';
const NOW = Date.UTC(2026, 11, 29, 12);
const free = (n: number, day = DAY) => Array.from({ length: n }, () => makeResult({ context: 'free', localDate: day }));
const base: GateInput = { gameId: 'color-focus', context: 'free', monetized: true, premium: false, results: [], monetization: EMPTY_MONETIZATION, day: DAY };

describe('free plays a day', () => {
  it('counts only free games finished today: training, warm-up and the check-in are free', () => {
    const results = [
      ...free(2),
      ...free(5, '2026-12-28'),
      makeResult({ context: 'training', localDate: DAY }),
      makeResult({ context: 'warmup', localDate: DAY }),
      makeResult({ context: 'assessment', localDate: DAY }),
    ];
    expect(freePlaysOn(results, DAY)).toBe(2);
    expect(allowance(results, EMPTY_MONETIZATION, DAY)).toEqual({ limit: FREE_PLAYS_PER_DAY, used: 2, left: 1 });
  });

  it('allows three free games, then stops free play until midnight', () => {
    expect(FREE_PLAYS_PER_DAY).toBe(3);
    expect(gate({ ...base, results: free(2) })).toEqual({ ok: true });
    expect(gate({ ...base, results: free(3) })).toEqual({ ok: false, reason: 'limit' });
    // The next local day starts again.
    expect(gate({ ...base, results: free(3), day: '2026-12-30' })).toEqual({ ok: true });
  });

  it('never limits daily training or the warm-up', () => {
    expect(gate({ ...base, context: 'training', results: free(10) })).toEqual({ ok: true });
    expect(gate({ ...base, context: 'warmup', results: free(10) })).toEqual({ ok: true });
  });

  it('adds one game for today per rewarded ad, and the extra does not carry to tomorrow', () => {
    let m = addExtraPlay(EMPTY_MONETIZATION, DAY);
    m = addExtraPlay(m, DAY);
    expect(allowance(free(3), m, DAY)).toEqual({ limit: 5, used: 3, left: 2 });
    expect(gate({ ...base, results: free(4), monetization: m })).toEqual({ ok: true });
    expect(gate({ ...base, results: free(5), monetization: m })).toEqual({ ok: false, reason: 'limit' });
    expect(allowance([], m, '2026-12-30').limit).toBe(FREE_PLAYS_PER_DAY);
    expect(addExtraPlay(m, '2026-12-30').extra).toEqual({ date: '2026-12-30', count: 1 });
  });
});

describe('premium games and the full version', () => {
  const premiumGames = ALL_GAMES.filter((g) => CATALOG[g.id].tier === 'premium').map((g) => g.id);

  it('marks 13 of the 28 games as premium', () => {
    expect(ALL_GAMES).toHaveLength(28);
    expect(premiumGames).toHaveLength(13);
  });

  it('locks premium games in every context for the free version', () => {
    for (const context of ['free', 'training', 'warmup'] as const)
      expect(gate({ ...base, gameId: 'spot-difference', context })).toEqual({ ok: false, reason: 'premium' });
  });

  it('opens everything, without limits, with the full version', () => {
    expect(gate({ ...base, gameId: 'spot-difference', premium: true })).toEqual({ ok: true });
    expect(gate({ ...base, results: free(20), premium: true })).toEqual({ ok: true });
  });

  it('changes nothing when the free version is switched off for the build', () => {
    expect(gate({ ...base, gameId: 'spot-difference', monetized: false })).toEqual({ ok: true });
    expect(gate({ ...base, results: free(20), monetized: false })).toEqual({ ok: true });
  });
});

describe('what the store confirmed', () => {
  it('keeps a lifetime purchase for good, offline included', () => {
    expect(entitlementActive({ kind: 'lifetime', checkedAt: 0, expiresAt: null }, NOW)).toBe(true);
  });

  it('keeps a yearly plan to its end, plus a short grace for a renewal not yet seen', () => {
    const e = { kind: 'yearly' as const, checkedAt: NOW - 1000, expiresAt: NOW + 1000 };
    expect(entitlementActive(e, NOW)).toBe(true);
    expect(entitlementActive(e, NOW + 1000 + RENEWAL_GRACE_MS - 1)).toBe(true);
    expect(entitlementActive(e, NOW + 1000 + RENEWAL_GRACE_MS)).toBe(false);
  });

  it('trusts a yearly plan with no known end for a limited time after the store last confirmed it', () => {
    const e = { kind: 'yearly' as const, checkedAt: NOW, expiresAt: null };
    expect(entitlementActive(e, NOW + UNCONFIRMED_TRUST_MS - 1)).toBe(true);
    expect(entitlementActive(e, NOW + UNCONFIRMED_TRUST_MS)).toBe(false);
    expect(entitlementActive(null, NOW)).toBe(false);
  });
});

describe('full-screen ads between games', () => {
  const ad = { monetized: true, premium: false, context: 'free' as const, installDay: '2026-12-20', day: DAY };

  it('come after every third free game, when its result is left', () => {
    expect([1, 2, 3, 4, 5, 6].map((n) => shouldShowInterstitial({ ...ad, freePlaysToday: n }))).toEqual([false, false, true, false, false, true]);
  });

  it('never come in training or the warm-up, on the install day, or with the full version', () => {
    expect(shouldShowInterstitial({ ...ad, freePlaysToday: 3, context: 'training' })).toBe(false);
    expect(shouldShowInterstitial({ ...ad, freePlaysToday: 3, context: 'warmup' })).toBe(false);
    expect(shouldShowInterstitial({ ...ad, freePlaysToday: 3, installDay: DAY })).toBe(false);
    expect(shouldShowInterstitial({ ...ad, freePlaysToday: 3, installDay: null })).toBe(false);
    expect(shouldShowInterstitial({ ...ad, freePlaysToday: 3, premium: true })).toBe(false);
    expect(shouldShowInterstitial({ ...ad, freePlaysToday: 3, monetized: false })).toBe(false);
  });
});
