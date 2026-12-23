import { renderRouter, screen } from 'expo-router/testing-library';

import type { TextScale } from '@/state/models';
import { updateSettings } from '@/state/store';
import { setupApp, tick } from '@/test-utils/render';

/**
 * Round 13 (P2) at large text: exercise labels, header titles and library game names were cut off on one line
 * ("Up next · Me…", "Daily traini…", "Distraction Chall…"); at large text they take a second line. At normal sizes they
 * stay on one line. Round 14: the second line starts at the app's Large size (1.15x).
 */
jest.setTimeout(30_000);

const { Dimensions } = jest.requireActual<typeof import('react-native')>('react-native');

async function training(fontScale: number, textScale: TextScale, url = '/training') {
  const before = Dimensions.get('window');
  Dimensions.set({ window: { ...before, width: 360, fontScale }, screen: { ...before, width: 360, fontScale } });
  setupApp({ lang: 'en' });
  if (textScale !== 1) updateSettings({ textScale });
  await renderRouter('./src/app', { initialUrl: url });
  await tick(300);
  return () => Dimensions.set({ window: before, screen: before });
}

const labels = () => screen.getAllByText(/^(Up next|Exercise \d) · /);

describe('labels at large text', () => {
  it('keeps exercise labels and the title on one line at normal text, with short skill names', async () => {
    const restore = await training(1, 1);
    try {
      expect(labels().length).toBeGreaterThan(0);
      for (const l of labels()) {
        expect(l.props.numberOfLines).toBe(1);
        expect(l.props.children).toMatch(/ · (Focus|Memory|Logic|Speed|Deep focus)$/);
      }
      expect(screen.getByRole('header', { name: 'Daily training' }).props.numberOfLines).toBe(1);
    } finally {
      restore();
    }
  });

  /** Round 14 (P2): at exactly 1.3x, the app's Extra large, "Exercise 4 · Deep fo…" was still cut (the rule was > 1.3). */
  it("gives them a second line from the app's Large size (1.15x), Extra large (1.3x) included", async () => {
    for (const [fontScale, textScale] of [
      [1, 1.15],
      [1, 1.3],
      [1.6, 1.3],
    ] as const) {
      const restore = await training(fontScale, textScale);
      try {
        for (const l of labels()) expect(l.props.numberOfLines).toBe(2);
        expect(screen.getByRole('header', { name: 'Daily training' }).props.numberOfLines).toBe(2);
      } finally {
        restore();
      }
    }
  });

  it('lets library game names take a second line at large text', async () => {
    for (const [fontScale, textScale, lines] of [
      [1, 1, 1],
      [1, 1.3, 2],
      [1.6, 1.3, 2],
    ] as const) {
      const restore = await training(fontScale, textScale, '/games');
      try {
        const names = screen.getAllByTestId(/^game-card-name-/);
        expect(names.length).toBeGreaterThan(0);
        for (const n of names) expect(n.props.numberOfLines).toBe(lines);
      } finally {
        restore();
      }
    }
  });
});
