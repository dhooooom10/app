import { renderRouter, screen } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';

import { HERO_STACK_AT } from '@/app/(tabs)/index';
import { updateSettings } from '@/state/store';
import type { TextScale } from '@/state/models';
import { setupApp, tick } from '@/test-utils/render';
import { fitRingLines, RING_LINE } from '@/ui';

/**
 * Round 13 at large text (system size up to 2x on top of the in-app size): the Today ring moves above the headline and
 * ring figures stay inside their rings.
 */
jest.setTimeout(30_000);

const { Dimensions } = jest.requireActual<typeof import('react-native')>('react-native');
// The ring figure is hidden from screen readers (the ring itself is labelled), so hidden elements are included.
const node = (id: string) => screen.getByTestId(id, { includeHiddenElements: true });
const style = (id: string) => StyleSheet.flatten(node(id).props.style);

async function today({ width = 360, fontScale = 1, textScale = 1 }: { width?: number; fontScale?: number; textScale?: TextScale }) {
  const before = Dimensions.get('window');
  Dimensions.set({ window: { ...before, width, fontScale }, screen: { ...before, width, fontScale } });
  setupApp({ lang: 'en' });
  if (textScale !== 1) updateSettings({ textScale });
  await renderRouter('./src/app', { initialUrl: '/' });
  await tick(300);
  return () => Dimensions.set({ window: before, screen: before });
}

/** Widest a line of `chars` characters at `fontSize` can be at its glyph edge `edge` px from the ring centre. */
function chord(ring: number, stroke: number, edge: number) {
  const R = (ring - 2 * stroke) / 2 - 2;
  return 2 * Math.sqrt(R * R - edge * edge);
}

describe('Today at large text', () => {
  it('keeps the ring beside the headline at normal text', async () => {
    const restore = await today({});
    try {
      expect(style('today-plan').flexDirection).toBe('row');
      expect(style('today-ring').width).toBe(108);
      expect(style('today-ring-figure').fontSize).toBe(28);
    } finally {
      restore();
    }
  });

  it('puts the ring above the headline and grows it from 1.4x text', async () => {
    expect(HERO_STACK_AT).toBe(1.4);
    const restore = await today({ fontScale: 1.6, textScale: 1.3 });
    try {
      expect(style('today-plan').flexDirection).not.toBe('row');
      expect(style('today-hero-text').flex).toBeUndefined(); // full width under the ring, not a squeezed column
      expect(style('today-ring').width).toBe(162); // 108 × 1.5
      // The figure grows with the text but stays inside the ring's hole: "0/4" at 0.66 em a character.
      const fs = style('today-ring-figure').fontSize as number;
      expect(fs).toBeGreaterThan(28);
      expect(3 * 0.66 * fs).toBeLessThanOrEqual(chord(162, 12, 0.4 * fs));
      expect(node('today-ring-figure').props.allowFontScaling).toBe(false);
    } finally {
      restore();
    }
  });
});

describe('Today at large text, round 14', () => {
  /** P3: "Good afternoon, Alexan…" was cut on one line between 1.2x and 1.39x. */
  it("gives the greeting a second line from the app's Large size", async () => {
    for (const [textScale, lines] of [
      [1, 1],
      [1.15, 2],
      [1.3, 2],
    ] as const) {
      const restore = await today({ textScale });
      try {
        expect(node('today-greeting').props.numberOfLines).toBe(lines);
      } finally {
        restore();
      }
    }
  });
});

describe('figures inside rings', () => {
  it('keeps the wanted sizes when they fit (result ring at normal text)', () => {
    expect(
      fitRingLines(132, 12, [
        { text: '100%', size: 34, em: 0.68 },
        { text: 'Accuracy', size: 13, em: 0.56 },
      ]),
    ).toEqual([34, 13]);
  });

  it('shrinks both lines together when the figure would cross the ring at 2x', () => {
    const [figure, label] = fitRingLines(198, 12, [
      { text: '100%', size: 68, em: 0.68 },
      { text: 'Accuracy', size: 26, em: 0.56 },
    ]);
    expect(figure).toBeLessThan(68);
    expect(figure).toBeGreaterThan(34); // still larger than at normal text
    expect(label / figure).toBeCloseTo(26 / 68, 1);
    // The figure's glyph row is widest at its top edge, which sits above the centre.
    const total = (figure + label) * RING_LINE;
    const edge = total / 2 - ((RING_LINE - 0.8) / 2) * figure;
    expect(4 * 0.68 * figure).toBeLessThanOrEqual(chord(198, 12, edge));
  });
});
