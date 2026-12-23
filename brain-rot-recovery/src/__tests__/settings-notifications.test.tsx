import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { setupApp, tick } from '@/test-utils/render';

/** Settings > Notifications opens the reminders on their own screen inside Settings, with Back to Settings. */
jest.setTimeout(30_000);

describe('Settings > Notifications', () => {
  it('opens the reminders screen, not another tab, and Back returns to Settings', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/settings' });
    await tick(300);
    await fireEvent.press(screen.getByTestId('settings-notifications'));
    await tick(300);
    expect(screen).toHavePathname('/reminders');
    // Round 14 (P3): the row said Notifications and opened a screen titled Reminders.
    expect(screen.getByRole('header', { name: 'Notifications' })).toBeTruthy();
    expect(screen.getByTestId('screen-reminders')).toContainElement(screen.getByTestId('reminder-training'));
    expect(screen.getByTestId('screen-reminders')).toContainElement(screen.getByTestId('reminder-break'));
    await fireEvent.press(screen.getByTestId('header-back'));
    await tick(300);
    expect(screen).toHavePathname('/settings');
  });

  it('Digital Wellness still shows the same reminders', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/wellness' });
    await tick(300);
    expect(screen.getByTestId('wellness-reminders')).toContainElement(screen.getByTestId('reminder-training'));
    expect(screen.getByTestId('wellness-reminders')).toContainElement(screen.getByTestId('reminder-break'));
  });
});
