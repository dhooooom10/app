import { renderRouter, screen } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';

import { TAB_LABEL_MAX } from '@/app/(tabs)/_layout';
import { updateProfile, updateSettings } from '@/state/store';
import type { TextScale } from '@/state/models';
import { setupApp, tick } from '@/test-utils/render';

/** Round 13 (P2): tab labels ignored the in-app size and, at large system text, were cut off in the fixed bar. */
jest.setTimeout(30_000);

const { Dimensions } = jest.requireActual<typeof import('react-native')>('react-native');

async function today({
  fontScale = 1,
  textScale = 1,
  lang = 'en' as 'en' | 'ar',
  name,
}: {
  fontScale?: number;
  textScale?: TextScale;
  lang?: 'en' | 'ar';
  name?: string;
}) {
  const before = Dimensions.get('window');
  Dimensions.set({ window: { ...before, width: 360, fontScale }, screen: { ...before, width: 360, fontScale } });
  setupApp({ lang });
  if (textScale !== 1) updateSettings({ textScale });
  if (name) updateProfile({ displayName: name });
  await renderRouter('./src/app', { initialUrl: '/' });
  await tick(300);
  return () => Dimensions.set({ window: before, screen: before });
}

describe('tab labels', () => {
  it('lets tab labels follow the text size only as far as they fit', async () => {
    expect(TAB_LABEL_MAX).toBe(1.2);
    const restore = await today({ fontScale: 2, textScale: 1.3 });
    try {
      const label = screen.getAllByText('Progress').find((n) => StyleSheet.flatten(n.props.style)?.fontSize);
      expect(StyleSheet.flatten(label?.props.style).fontSize).toBe(16); // 13 × 1.2
    } finally {
      restore();
    }
  });
});
