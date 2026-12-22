import { render } from '@testing-library/react-native';

import { FIG_COLORS } from '@/games/pattern-recognition/engine';
import { FigurePanel } from '@/games/pattern-recognition/FigurePanel';
import { setupApp } from '@/test-utils/render';

import { palettes } from '../tokens';

/**
 * Pattern Recognition asks which figure comes next, and some rules are about colour. Those figures must stay apart for
 * players with a colour-vision deficiency too (WCAG 1.4.1), so each pair is compared in CIELAB after simulating
 * protanopia, deuteranopia and tritanopia (Machado, Oliveira and Fernandes 2009, full severity).
 */
type RGB = [number, number, number];

const toLinear = (hex: string): RGB =>
  [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as RGB;

const SIMULATIONS: Record<string, number[][] | null> = {
  normal: null,
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

const simulate = (c: RGB, m: number[][] | null): RGB =>
  m ? (m.map((row) => Math.min(1, Math.max(0, row[0] * c[0] + row[1] * c[1] + row[2] * c[2]))) as RGB) : c;

function lab([r, g, b]: RGB): RGB {
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047;
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t) / 116 + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

const distance = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The smallest CIELAB distance between any two of the colours, under one simulation. */
function closestPair(colours: Record<string, string>, m: number[][] | null) {
  const keys = Object.keys(colours);
  let worst = { d: Infinity, pair: '' };
  for (let i = 0; i < keys.length; i++)
    for (let j = i + 1; j < keys.length; j++) {
      const d = distance(lab(simulate(toLinear(colours[keys[i]]), m)), lab(simulate(toLinear(colours[keys[j]]), m)));
      if (d < worst.d) worst = { d, pair: `${keys[i]}/${keys[j]}` };
    }
  return worst;
}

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
    const near = (a: string, b: string) => distance(lab(toLinear(a)), lab(toLinear(b))) < 10;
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
