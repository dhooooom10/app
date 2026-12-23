import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';

import { darkScheme, lightScheme } from '@/theme/palette.generated';
import { setupApp, tick } from '@/test-utils/render';

const cardBg = () => (StyleSheet.flatten(screen.getByTestId('reminders-card').props.style) as { backgroundColor: string }).backgroundColor;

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
    // Round 15 (P3-5): the screen had the Settings background but its card kept the Wellness tint.
    expect([lightScheme.surface, darkScheme.surface]).toContain(cardBg());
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
    expect([lightScheme.wellnessSoft, darkScheme.wellnessSoft]).toContain(cardBg());
  });
});
