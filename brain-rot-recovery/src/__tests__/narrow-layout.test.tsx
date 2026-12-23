import { renderRouter, screen } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';

import { setupApp, tick } from '@/test-utils/render';
import { HIT, space } from '@/theme';

/** Round 12 (P3) at 360 px: a smaller Today ring leaves the headline more room, and the up-next tagline starts under its title. */
jest.setTimeout(30_000);

const { Dimensions } = jest.requireActual<typeof import('react-native')>('react-native');
const width = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style).width;

async function at(w: number, url: string) {
  const before = Dimensions.get('window');
  Dimensions.set({ window: { ...before, width: w }, screen: { ...before, width: w } });
  setupApp({ lang: 'en' });
  await renderRouter('./src/app', { initialUrl: url });
  await tick(300);
  return () => Dimensions.set({ window: before, screen: before });
}

describe('narrow phones', () => {
  it.each([
    [360, 108],
    [430, 124],
  ])('Today ring at %i px is %i wide', async (w, size) => {
    const restore = await at(w, '/');
    try {
      expect(width('today-ring')).toBe(size);
    } finally {
      restore();
    }
  });

  it('starts the up-next tagline under the exercise title, not under the glyph tile', async () => {
    const restore = await at(360, '/training');
    try {
      expect(StyleSheet.flatten(screen.getByTestId('training-next-tagline').props.style).paddingStart).toBe(HIT + space.md);
    } finally {
      restore();
    }
  });
});
