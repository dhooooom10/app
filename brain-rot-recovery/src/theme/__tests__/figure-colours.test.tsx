import { render } from '@testing-library/react-native';

import { FIG_COLORS } from '@/games/pattern-recognition/engine';
import { FigurePanel } from '@/games/pattern-recognition/FigurePanel';
import { closestPair, colourDistance, SIMULATIONS } from '@/test-utils/colour-vision';
import { setupApp } from '@/test-utils/render';

import { palettes } from '../tokens';

/**
 * Pattern Recognition asks which figure comes next, and some rules are about colour. Those figures must stay apart for
 * players with a colour-vision deficiency too (WCAG 1.4.1), so each pair is compared in CIELAB after simulating
 * protanopia, deuteranopia and tritanopia.
 */
describe('Pattern Recognition figure colours', () => {
  it.each(['dark', 'light'] as const)('%s: every colour the engine uses has a figure colour', (scheme) => {
    expect(Object.keys(palettes[scheme].figure).sort()).toEqual([...FIG_COLORS].sort());
  });

  it.each(['dark', 'light'] as const)('%s: every pair stays at least 20 apart, with and without a colour-vision deficiency', (scheme) => {
    for (const [name, m] of Object.entries(SIMULATIONS)) {
      const worst = closestPair(palettes[scheme].figure, m);
      expect({ scheme, name, pair: worst.pair, ok: worst.d >= 20 }).toEqual({ scheme, name, pair: worst.pair, ok: true });
    }
  });

  it('measures the old purple and blue as the same colour under deuteranopia, as the review found', () => {
    expect(closestPair({ blue: '#4C99F8', purple: '#AC77FA' }, SIMULATIONS.deuteranopia).d).toBeLessThan(2);
  });

  it.each(['dark', 'light'] as const)('%s: figures are drawn in the Logic family, not in the main button or Memory colour', (scheme) => {
    const p = palettes[scheme];
    const near = (a: string, b: string) => colourDistance(a, b) < 10;
    expect(near(p.figure.teal, p.primary)).toBe(false);
    expect(near(p.figure.purple, p.skill.memory)).toBe(false);
    expect(near(p.figure.purple, p.skillBlock.memory)).toBe(false);
  });
});

describe('FigurePanel', () => {
  it('draws figures from the figure palette', async () => {
    setupApp({ lang: 'en' });
    const view = await render(<FigurePanel figure={{ kind: 'circle', color: 'purple', rotation: 0, count: 1, size: 2 }} size={100} />);
    const json = JSON.stringify(view.toJSON());
    // react-native-svg stores a fill as an opaque ARGB number.
    const argb = (hex: string) => String(0xff000000 + parseInt(hex.slice(1), 16));
    expect(json).toContain(argb(palettes.light.figure.purple));
    expect(json).not.toContain(argb(palettes.light.game.purple));
  });
});
