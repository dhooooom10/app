import { renderRouter, screen } from 'expo-router/testing-library';

import { updateProfile, updateSettings } from '@/state/store';
import type { TextScale } from '@/state/models';
import { setupApp, tick } from '@/test-utils/render';

/** Round 13 (P2): the English greeting used the Arabic comma when a name was set ("Good afternoon، Sam"). */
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

describe('greeting', () => {
  it.each([
    ['en', 'Sam', 'Sam'],
    ['ar', 'سارة', 'سارة'],
  ] as const)('greets by name with the comma of the language (%s)', async (lang, name, shown) => {
    const restore = await today({ lang, name });
    try {
      const greeting = screen.getByText(new RegExp(`${shown}$`)).props.children as string;
      expect(greeting).toMatch(lang === 'en' ? /^Good (morning|afternoon|evening), Sam$/ : /، سارة$/);
      expect(greeting.includes('،')).toBe(lang === 'ar');
    } finally {
      restore();
    }
  });
});
