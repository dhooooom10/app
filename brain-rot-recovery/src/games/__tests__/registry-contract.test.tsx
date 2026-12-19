import { act, render, screen } from '@testing-library/react-native';

import { CATALOG } from '@/core/catalog';
import { GAME_IDS } from '@/core/types';
import { getGame as g, registeredGames } from '@/games/registry';
import { ICONS } from '@/ui/iconData';
import { setupApp, tick } from '@/test-utils/render';

/**
 * A contract every registered game must meet, checked the same way for all:
 * complete bilingual strings, a real icon, and a component that renders at the
 * lowest, middle and highest level (short and full) without crashing, pauses
 * cleanly and leaves no timers running after unmount.
 */
const games = registeredGames();

describe('game registry', () => {
  it('registers every game in the catalog, each exactly once', () => {
    const ids = games.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(GAME_IDS).toContain(id);
      expect(g(id).id).toBe(id);
    }
    // The acceptance bar is 15 complete games; the whole catalog (28) is registered.
    expect([...ids].sort()).toEqual([...GAME_IDS].sort());
    expect(ids).toHaveLength(28);
  });

  it.each(games.map((g) => [g.id, g] as const))('%s has complete strings in both languages and a known icon', (_id, g) => {
    expect(ICONS).toHaveProperty(g.icon);
    for (const lang of ['en', 'ar'] as const) {
      const s = g.strings[lang];
      expect(s.name.trim().length).toBeGreaterThan(1);
      expect(s.tagline.trim().length).toBeGreaterThan(3);
      expect(s.rule.trim().length).toBeGreaterThan(5);
      // "Understandable in a few seconds": the rule is one short sentence.
      expect(s.rule.length).toBeLessThanOrEqual(140);
    }
    // Arabic strings are actually Arabic.
    expect(g.strings.ar.name).toMatch(/[\u0600-\u06FF]/);
    expect(g.strings.ar.rule).toMatch(/[\u0600-\u06FF]/);
    expect(CATALOG[g.id]).toBeDefined();
  });
});

describe.each(games.map((g) => [g.id, g] as const))('%s renders safely', (_id, g) => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it.each([
    [1, false, 'en'],
    [5, true, 'ar'],
    [10, false, 'ar'],
  ] as const)('level %i (short=%s, %s)', async (level, short, lang) => {
    setupApp({ lang });
    const onFinish = jest.fn();
    const props = {
      level,
      seed: 4242,
      timeScale: 1,
      short,
      reduceMotion: false,
      area: { width: 360, height: 600 },
      onFinish,
      onProgress: jest.fn(),
    };
    const view = await render(<g.Component {...props} paused={false} />);
    await tick(1500, 250);
    expect(screen.toJSON()).toBeTruthy();
    // Pausing then resuming must not throw.
    await view.rerender(<g.Component {...props} paused />);
    await tick(1000, 250);
    await view.rerender(<g.Component {...props} paused={false} />);
    await tick(500, 250);
    // A game never reports a result without being played this briefly... unless it is a valid outcome.
    for (const [outcome] of onFinish.mock.calls) {
      expect(outcome.total).toBeGreaterThanOrEqual(0);
    }
    expect(onFinish.mock.calls.length).toBeLessThanOrEqual(1);
    const callsBefore = onFinish.mock.calls.length;
    await act(async () => view.unmount());
    // No intervals or self-rescheduling loops survive unmount (battery), and nothing fires late.
    // (Run outside act: act itself schedules a scheduler tick.)
    jest.runOnlyPendingTimers();
    expect(jest.getTimerCount()).toBe(0);
    expect(onFinish.mock.calls.length).toBe(callsBefore);
  });

  if (g.Example) {
    it('example renders in both languages', async () => {
      const Ex = g.Example!;
      for (const lang of ['en', 'ar'] as const) {
        setupApp({ lang });
        const v = await render(<Ex />);
        expect(screen.toJSON()).toBeTruthy();
        await act(async () => v.unmount());
      }
    });
  }
});
