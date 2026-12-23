import { renderRouter, screen } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';

import { HERO_STACK_AT } from '@/app/(tabs)/index';
import { updateSettings } from '@/state/store';
import type { TextScale } from '@/state/models';
import { setupApp, tick } from '@/test-utils/render';
import { fitRingLines, RING_LINE } from '@/ui';
import { emWidth, FIT_SAFETY, unbreakable } from '@/ui/fit';

/**
 * Round 13 at large text (system size up to 2x on top of the in-app size): the Today ring moves above the headline and
 * ring figures stay inside their rings.
 */
jest.setTimeout(30_000);

const { Dimensions } = jest.requireActual<typeof import('react-native')>('react-native');
// The ring figure is hidden from screen readers (the ring itself is labelled), so hidden elements are included.
const node = (id: string) => screen.getByTestId(id, { includeHiddenElements: true });
const style = (id: string) => StyleSheet.flatten(node(id).props.style);

async function today({
  width = 360,
  height = 800,
  fontScale = 1,
  textScale = 1,
}: {
  width?: number;
  height?: number;
  fontScale?: number;
  textScale?: TextScale;
}) {
  const before = Dimensions.get('window');
  Dimensions.set({ window: { ...before, width, height, fontScale }, screen: { ...before, width, height, fontScale } });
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
  /** P3: at 2x on a 360 x 640 phone the grown ring pushed Start training below the fold. */
  it('keeps the stacked ring at its normal size on a short phone', async () => {
    const restore = await today({ height: 640, fontScale: 2 });
    try {
      expect(style('today-plan').flexDirection).not.toBe('row');
      expect(style('today-ring').width).toBe(108);
    } finally {
      restore();
    }
  });

  /** Round 15 (P3-1): at 2x on 360 x 640 the greeting, headline and minutes line still pushed Start training under the tab bar. */
  it('puts the greeting beside the ring and leaves out the minutes line on a short phone', async () => {
    let restore = await today({ height: 640, fontScale: 2 });
    try {
      expect(screen.getByTestId('today-ring-row')).toContainElement(node('today-ring'));
      expect(screen.getByTestId('today-ring-row')).toContainElement(node('today-greeting'));
      expect(screen.queryByTestId('today-minutes')).toBeNull();
    } finally {
      restore();
    }
    restore = await today({ height: 800, fontScale: 2 });
    try {
      expect(screen.queryByTestId('today-ring-row')).toBeNull();
      expect(screen.getByTestId('today-minutes')).toBeTruthy();
    } finally {
      restore();
    }
  });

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

  /** P2: "Processi / ng speed" in the fixed 112 px tile from 1.2x; at 2x "Memo / ry" and a split «المعالجة». */
  it('grows the skill tiles with the text and keeps every word of their labels whole', async () => {
    for (const [fontScale, width, speed] of [
      [1, 112, 'Processing speed'],
      [1.3, 146, 'Speed'],
      [2, 179, 'Speed'],
    ] as const) {
      const restore = await today({ fontScale });
      try {
        expect(style('today-skill-speed').width).toBe(width);
        expect(node('today-skill-speed-label').props.children).toBe(speed);
        expect(node('today-skill-speed').props.accessibilityLabel).toBe('Processing speed');
        for (const skill of ['focus', 'memory', 'logic', 'speed', 'deep'] as const) {
          const label = node(`today-skill-${skill}-label`);
          const px = (StyleSheet.flatten(label.props.style).fontSize as number) * Math.min(fontScale, 2);
          for (const word of unbreakable(String(label.props.children))) {
            expect(emWidth(word, 'semibold') * px * FIT_SAFETY).toBeLessThanOrEqual(width - 24);
          }
        }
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
