import { renderRouter, screen } from 'expo-router/testing-library';

import type { TextScale } from '@/state/models';
import { updateSettings } from '@/state/store';
import { setupApp, tick } from '@/test-utils/render';

/**
 * Round 13 (P2) at large text: exercise labels, header titles and library game names were cut off on one line
 * ("Up next · Me…", "Daily traini…", "Distraction Chall…"); from 1.3x text they take a second line. At normal sizes they
 * stay on one line.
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

  it('gives them a second line from 1.3x text', async () => {
    const restore = await training(1.6, 1.3);
    try {
      for (const l of labels()) expect(l.props.numberOfLines).toBe(2);
      expect(screen.getByRole('header', { name: 'Daily training' }).props.numberOfLines).toBe(2);
    } finally {
      restore();
    }
  });

  it('lets library game names take a second line from 1.3x text', async () => {
    for (const [fontScale, textScale, lines] of [
      [1, 1, 1],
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
