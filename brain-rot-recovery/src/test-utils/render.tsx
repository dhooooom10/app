import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import type { Lang } from '@/i18n';
import { initApp, resetStoreForTests, updateProfile } from '@/state/store';

import { openNodeDriver } from './nodeDriver';

/** Fresh in-memory database + store for a UI test. */
export function setupApp(opts: { lang?: Lang; ageGroup?: 'child' | 'teen' | 'adult' | 'senior'; onboarded?: boolean } = {}) {
  resetStoreForTests();
  initApp(openNodeDriver(), { language: opts.lang ?? 'en' });
  updateProfile({ ageGroup: opts.ageGroup ?? 'adult', onboarded: opts.onboarded ?? true });
}

export async function renderUI(ui: ReactElement) {
  return render(ui);
}

/** GameShell only mounts a game once its play area has a size. */
export async function layoutPlayArea(width = 360, height = 620) {
  await fireEvent(screen.getByTestId('play-area'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height } } });
}

/** Advance fake timers in small steps so effects scheduled along the way also run. */
export async function tick(ms: number, step = 100) {
  for (let t = 0; t < ms; t += step) {
    await act(async () => {
      jest.advanceTimersByTime(Math.min(step, ms - t));
    });
  }
}
