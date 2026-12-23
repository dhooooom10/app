import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { setupApp, tick } from '@/test-utils/render';

/**
 * Round 15 (P2-2): the warm-up and the running focus session had a fixed, centred body. At 2x text on a 640 to 667 px
 * tall phone it grew taller than its space and ran under the header and the Skip or Pause button. Both now scroll
 * when they do not fit (and stay centred when they do).
 */
jest.setTimeout(30_000);

describe('warm-up and focus session at large text', () => {
  it('the breathing warm-up scrolls', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/warmup' });
    await tick(100);
    expect(screen.getByTestId('screen-warmup-breath-scroll')).toContainElement(screen.getByTestId('warmup-phase'));
  });

  it('the running focus session scrolls', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/focus-session' });
    await tick(100);
    await fireEvent.press(screen.getByTestId('focus-start'));
    await tick(100);
    expect(screen.getByTestId('screen-focus-running-scroll')).toContainElement(screen.getByTestId('focus-clock'));
  });
});
