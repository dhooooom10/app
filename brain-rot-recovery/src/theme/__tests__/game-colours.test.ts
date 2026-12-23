import { ITEM_COLORS } from '@/games/kit/items';
import { COLOR_KEYS } from '@/games/color-focus/engine';
import { closestPair, colourDistance, SIMULATIONS } from '@/test-utils/colour-vision';

import { palettes } from '../tokens';

/**
 * Game stimuli: in Colour Focus, Odd One Out, Spot the Difference, Symbol Match, Selective Attention, Missing Piece,
 * Visual Memory and Focus Timer, telling two colours apart is part of the task. Every pair of game colours must stay
 * apart for normal vision and for the three colour-vision deficiencies (WCAG 1.4.1), in both schemes.
 */
describe('game colours', () => {
  it.each(['dark', 'light'] as const)('%s: every item colour and Colour Focus ink has a game colour', (scheme) => {
    const keys = Object.keys(palettes[scheme].game);
    for (const k of [...ITEM_COLORS, ...COLOR_KEYS]) expect(keys).toContain(k);
  });

  it.each(['dark', 'light'] as const)('%s: every pair stays at least 20 apart, with and without a colour-vision deficiency', (scheme) => {
    for (const [name, m] of Object.entries(SIMULATIONS)) {
      const worst = closestPair(palettes[scheme].game, m);
      expect({ scheme, name, pair: worst.pair, ok: worst.d >= 20 }).toEqual({ scheme, name, pair: worst.pair, ok: true });
    }
  });

  it('measures the old blue and purple as one colour under deuteranopia, as the review found', () => {
    // Round 12: dark blue #4C99F8 and purple #AC77FA, 0.7 apart for a deuteranope.
    expect(colourDistance('#4C99F8', '#AC77FA', SIMULATIONS.deuteranopia)).toBeLessThan(2);
  });
});
