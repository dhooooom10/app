import { render } from '@testing-library/react-native';
import { I18nManager } from 'react-native';

import { setupApp } from '@/test-utils/render';

import { CategoryGlyph } from '../CategoryArt';

async function mirrored(skill: 'speed' | 'focus') {
  const r = await render(<CategoryGlyph skill={skill} color="#B4E373" />);
  return JSON.stringify(r.toJSON()).includes('"scaleX":-1');
}

describe('CategoryGlyph', () => {
  const was = I18nManager.isRTL;
  const setRTL = (v: boolean) => Object.defineProperty(I18nManager, 'isRTL', { value: v, configurable: true, writable: true });
  afterEach(() => setRTL(was));

  it('points the speed chevrons forward in the reading direction', async () => {
    setRTL(true);
    setupApp({ lang: 'ar' });
    expect(await mirrored('speed')).toBe(true);
    expect(await mirrored('focus')).toBe(false);
    setRTL(false);
    setupApp({ lang: 'en' });
    expect(await mirrored('speed')).toBe(false);
  });
});
