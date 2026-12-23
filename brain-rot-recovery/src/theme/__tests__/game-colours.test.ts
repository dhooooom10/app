import { ITEM_COLORS } from '@/games/kit/items';
import { COLOR_KEYS } from '@/games/color-focus/engine';
import { closestPair, colourDistance, SIMULATIONS } from '@/test-utils/colour-vision';

import { palettes } from '../tokens';

/** WCAG 2.x contrast ratio of two #RRGGBB colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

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

  /**
   * Round 13 (P1): light orange ink measured 2.90:1 on the play background, under 3:1 for Colour Focus's 52 px word.
   * Every game colour keeps 3:1 on each surface stimuli are drawn on: the play background and both card surfaces.
   */
  it.each(['dark', 'light'] as const)('%s: every game colour has 3:1 contrast on bg, surface and surfaceAlt', (scheme) => {
    const p = palettes[scheme];
    for (const [k, hex] of Object.entries(p.game)) {
      for (const surface of ['bg', 'surface', 'surfaceAlt'] as const) {
        const ratio = contrast(hex, p[surface]);
        expect({ scheme, k, surface, ok: ratio >= 3 }).toEqual({ scheme, k, surface, ok: true });
      }
    }
  });

  it('measures the old light orange under 3:1 on the light background, as the review found', () => {
    expect(contrast('#D37E07', palettes.light.bg)).toBeLessThan(3);
  });

  it('measures the old blue and purple as one colour under deuteranopia, as the review found', () => {
    // Round 12: dark blue #4C99F8 and purple #AC77FA, 0.7 apart for a deuteranope.
    expect(colourDistance('#4C99F8', '#AC77FA', SIMULATIONS.deuteranopia)).toBeLessThan(2);
  });
});
