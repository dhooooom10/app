import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { setupApp, tick } from '@/test-utils/render';

/** Settings > Notifications must open Wellness at its reminders block, not at the top of the tab. */
jest.setTimeout(30_000);

describe('Settings > Notifications', () => {
  it('opens Wellness with the reminders section requested', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/settings' });
    await tick(300);
    await fireEvent.press(screen.getByTestId('settings-notifications'));
    await tick(300);
    expect(screen).toHavePathname('/wellness');
    expect(screen).toHaveSearchParams(expect.objectContaining({ section: 'reminders' }));
    // The block it scrolls to holds both reminder switches.
    expect(screen.getByTestId('wellness-reminders')).toContainElement(screen.getByTestId('reminder-training'));
    expect(screen.getByTestId('wellness-reminders')).toContainElement(screen.getByTestId('reminder-break'));
  });
});
