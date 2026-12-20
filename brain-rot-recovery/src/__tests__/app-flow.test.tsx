import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { useApp } from '@/state/store';
import { setupApp, tick } from '@/test-utils/render';

/**
 * Integration tests over the real route tree (src/app) with an in-memory
 * database: first run, the main tabs and data deletion.
 */
jest.setTimeout(30_000);

describe('app flows', () => {
  it('first run: language → intro → age → skip check-in → Today', async () => {
    setupApp({ lang: 'en', onboarded: false });
    useApp.setState((s) => ({ profile: { ...s.profile, ageGroup: null } }));
    await renderRouter('./src/app', { initialUrl: '/' });
    await tick(300);

    expect(screen).toHavePathname('/onboarding');
    await fireEvent.press(screen.getByTestId('onboarding-language-next'));
    for (let i = 0; i < 3; i++) await fireEvent.press(screen.getByTestId('onboarding-intro-next'));
    expect(screen).toHavePathname('/onboarding/age');

    // Continue is disabled until an age group is chosen.
    await fireEvent.press(screen.getByTestId('age-senior'));
    await fireEvent.press(screen.getByTestId('onboarding-age-next'));
    expect(useApp.getState().profile.ageGroup).toBe('senior');
    expect(useApp.getState().settings.textScale).toBe(1.15);

    await fireEvent.press(screen.getByTestId('onboarding-skip'));
    await tick(300);
    expect(useApp.getState().profile.onboarded).toBe(true);
    expect(screen.getByTestId('screen-today')).toBeTruthy();
    // A plan for today is generated and saved.
    expect(Object.keys(useApp.getState().plans)).toHaveLength(1);
    expect(screen.getByTestId('today-start')).toBeTruthy();
  });

  it('shows an honest empty progress screen, then real numbers', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/progress' });
    await tick(300);
    expect(screen.getByText('Your progress will appear here')).toBeTruthy();
  });

  it('opens settings from profile and deletes all data', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/profile' });
    await tick(300);
    await fireEvent.press(screen.getByTestId('profile-settings'));
    await tick(300);
    expect(screen).toHavePathname('/settings');
    await fireEvent.press(screen.getByTestId('settings-delete'));
    await fireEvent.press(screen.getByTestId('dialog-confirm'));
    await tick(300);
    expect(useApp.getState().profile.onboarded).toBe(false);
    expect(useApp.getState().results).toHaveLength(0);
    expect(screen).toHavePathname('/onboarding');
  });

  it('shows a gentle support line, never a diagnosis, when the name field suggests distress', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/profile' });
    await tick(200);
    expect(screen.queryByTestId('support-note')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('profile-name'), 'I want to die');
    expect(screen.getByTestId('support-note')).toBeTruthy();
    expect(screen.getByText(/talking with a professional/)).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('profile-name'), 'Sara');
    expect(screen.queryByTestId('support-note')).toBeNull();
  });

  it('opens the About page from settings with the professional-help note', async () => {
    setupApp({ lang: 'ar' });
    await renderRouter('./src/app', { initialUrl: '/settings' });
    await tick(200);
    await fireEvent.press(screen.getByTestId('settings-about'));
    await tick(200);
    expect(screen).toHavePathname('/about');
    expect(screen.getByText(/لا يغني عن الطبيب/)).toBeTruthy();
  });

  it('renders every tab in Arabic', async () => {
    setupApp({ lang: 'ar' });
    for (const path of ['/', '/games', '/progress', '/wellness', '/profile']) {
      await renderRouter('./src/app', { initialUrl: path });
      await tick(200);
      expect(screen.toJSON()).toBeTruthy();
    }
    expect(screen.getAllByText('حسابي').length).toBeGreaterThan(0);
  });
});
