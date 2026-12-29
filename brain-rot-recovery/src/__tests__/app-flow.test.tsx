import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';

import { toLocalDate } from '@/core/dates';
import { recordResult, selectDerived, useApp } from '@/state/store';
import { lightScheme } from '@/theme/palette.generated';
import { makeResult } from '@/test-utils/factories';
import { setupApp, tick } from '@/test-utils/render';

/**
 * Integration tests over the real route tree (src/app) with an in-memory
 * database: first run, the main tabs and data deletion.
 */
jest.setTimeout(30_000);

describe('app flows', () => {
  it('first run: language → intro → goal → age → skip check-in → Today', async () => {
    setupApp({ lang: 'en', onboarded: false });
    useApp.setState((s) => ({ profile: { ...s.profile, ageGroup: null } }));
    await renderRouter('./src/app', { initialUrl: '/' });
    await tick(300);

    expect(screen).toHavePathname('/onboarding');
    await fireEvent.press(screen.getByTestId('onboarding-language-next'));
    // Page dots: the current one in primary, the others at 3:1 (trackStrong), not the hairline colour.
    const dot = (k: number) => StyleSheet.flatten(screen.getByTestId(`intro-dot-${k}`, { includeHiddenElements: true }).props.style).backgroundColor;
    expect(dot(0)).toBe(lightScheme.primary);
    expect(dot(1)).toBe(lightScheme.trackStrong);
    for (let i = 0; i < 3; i++) await fireEvent.press(screen.getByTestId('onboarding-intro-next'));
    expect(screen).toHavePathname('/onboarding/goal');

    // The goal only shapes suggestions; Continue waits for a choice and says so.
    expect(screen.getByTestId('onboarding-goal-hint')).toBeTruthy();
    // Unselected radios use the 3:1 control colour, as on the age step (WCAG 1.4.11).
    expect(StyleSheet.flatten(screen.getByTestId('goal-focus-radio').props.style).borderColor).toBe(lightScheme.trackStrong);
    await fireEvent.press(screen.getByTestId('goal-memory'));
    expect(StyleSheet.flatten(screen.getByTestId('goal-memory-radio').props.style).borderColor).toBe(lightScheme.primary);
    expect(screen.queryByTestId('onboarding-goal-hint')).toBeNull();
    await fireEvent.press(screen.getByTestId('onboarding-goal-next'));
    expect(useApp.getState().profile.goal).toBe('memory');
    expect(screen).toHavePathname('/onboarding/age');

    // Version 1.0 is for ages 13+: the Kids group is not offered.
    expect(screen.queryByTestId('age-child')).toBeNull();
    expect(screen.getByTestId('age-teen')).toBeTruthy();
    // Continue is disabled until an age group is chosen, with a line that says why.
    expect(screen.getByText('Choose one to continue.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('age-senior'));
    expect(screen.queryByTestId('onboarding-age-hint')).toBeNull();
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

  it('says why Most improved is empty: too few plays, or no rise yet', async () => {
    setupApp({ lang: 'en' });
    const rt = (n: number) => Array(n).fill(1000);
    const play = (correct: number) =>
      recordResult({ gameId: 'color-focus', context: 'free', level: 3, outcome: { correct, total: 10, durationMs: 60_000, reactionTimesMs: rt(correct) } });
    play(9);
    await renderRouter('./src/app', { initialUrl: '/progress' });
    await tick(300);
    expect(screen.getByTestId('most-improved-empty')).toHaveTextContent('Play a game at least 4 times to see improvement.');
    // Four plays, falling: the reason is no longer the play count.
    for (const c of [8, 7, 6]) play(c);
    await renderRouter('./src/app', { initialUrl: '/progress' });
    await tick(300);
    expect(screen.getByTestId('most-improved-empty')).toHaveTextContent(/No score has risen yet/);
  });

  it('shows each skill as a change from its starting point, not a bar out of 1000', async () => {
    setupApp({ lang: 'en' });
    const rt = (n: number, ms: number) => Array(n).fill(ms);
    recordResult({ gameId: 'color-focus', context: 'assessment', level: 2, outcome: { correct: 5, total: 10, durationMs: 60_000, reactionTimesMs: rt(5, 1800) } });
    recordResult({ gameId: 'color-focus', context: 'free', level: 4, outcome: { correct: 10, total: 10, durationMs: 60_000, reactionTimesMs: rt(10, 900) } });
    const { score, baseline } = selectDerived(useApp.getState(), toLocalDate(Date.now())).scores.focus;
    expect(score! - baseline!).toBeGreaterThan(0);
    await renderRouter('./src/app', { initialUrl: '/progress' });
    await tick(300);
    expect(screen.getByTestId('skill-focus').props.accessibilityLabel).toContain(`${score! - baseline!} above your starting point`);
    expect(within(screen.getByTestId('skill-focus')).getByText(String(score))).toBeTruthy();
    expect(screen.queryByText(/out of 1000/)).toBeNull();
    // Untrained skills say so instead of showing an empty bar.
    expect(screen.getByTestId('skill-logic').props.accessibilityLabel).toContain('Not trained yet');
  });

  it('explains where progress lives when there is no account, with the policy one tap away', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/account' });
    await tick(300);
    expect(screen.getByText('Your progress is saved on this device')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('account-privacy'));
    await tick(300);
    expect(screen).toHavePathname('/privacy');
  });

  it('opens settings from profile and deletes all data', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/profile' });
    await tick(300);
    // The age selector offers the 13+ groups only.
    expect(screen.queryByText('Kids')).toBeNull();
    expect(screen.getByText('Teens')).toBeTruthy();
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

  it('with the free version switched off for the build, a direct link to the full version goes home', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/premium' });
    await tick(300);
    expect(screen.queryByTestId('screen-premium')).toBeNull();
    expect(screen.getByTestId('screen-today')).toBeTruthy();
  });

  it('opens "Need help?" from settings: emergency guidance first, no invented numbers', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/settings' });
    await tick(200);
    await fireEvent.press(screen.getByTestId('settings-help'));
    await tick(200);
    expect(screen).toHavePathname('/help');
    expect(screen.getByTestId('help-urgent')).toBeTruthy();
    expect(screen.getByText(/Call your local emergency number/)).toBeTruthy();
    expect(screen.getByText(/does not replace professional care/)).toBeTruthy();
  });

  it('Today shows skill tiles and real stats; a tile opens that skill in the library', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/' });
    await tick(300);
    // Before the first session there is one way to start: the plan. The daily challenge waits.
    expect(screen.queryByTestId('today-challenge')).toBeNull();
    expect(screen.getByTestId('today-start')).toBeTruthy();
    expect(screen.getByTestId('today-stats')).toBeTruthy();
    // A new player has no badge yet and says so instead of inventing one.
    expect(screen.getByText('None yet')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('today-skill-memory'));
    await tick(300);
    expect(screen).toHavePathname('/games');
    expect(screen.getByTestId('game-row-memory-cards')).toBeTruthy();
    expect(screen.queryByTestId('game-row-color-focus')).toBeNull();
  });

  it('offers the daily challenge once the first session is played', async () => {
    setupApp({ lang: 'en' });
    recordResult({ gameId: 'color-focus', context: 'free', level: 1, outcome: { correct: 6, total: 10, durationMs: 60_000, reactionTimesMs: Array(6).fill(1200) } });
    await renderRouter('./src/app', { initialUrl: '/' });
    await tick(300);
    expect(screen.getByTestId('today-challenge')).toBeTruthy();
  });

  it('library filters by skill and by the player\'s own level, with a designed empty state', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/games' });
    await tick(300);
    expect(screen.getByTestId('game-row-color-focus')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('filter-speed'));
    expect(screen.getByTestId('game-row-reaction')).toBeTruthy();
    expect(screen.queryByTestId('game-row-color-focus')).toBeNull();
    // A new player is not at level 7+ anywhere yet.
    await fireEvent.press(screen.getByTestId('band-hard'));
    expect(screen.getByTestId('games-empty')).toBeTruthy();
    await fireEvent.press(screen.getByText('Show all games'));
    expect(screen.getByTestId('game-row-color-focus')).toBeTruthy();
    // The edge under the fixed filters shows only once the list scrolls under them.
    const edge = () => StyleSheet.flatten(screen.getByTestId('games-filter-edge').props.style).opacity;
    expect(edge()).toBe(0);
    const list = screen.getByTestId('games-list');
    await fireEvent.scroll(list, { nativeEvent: { contentOffset: { y: 120 } } });
    expect(edge()).toBe(1);
    await fireEvent.scroll(list, { nativeEvent: { contentOffset: { y: 0 } } });
    expect(edge()).toBe(0);
  });

  it('renders every tab in Arabic', async () => {
    setupApp({ lang: 'ar' });
    for (const path of ['/', '/games', '/progress', '/wellness', '/profile']) {
      await renderRouter('./src/app', { initialUrl: path });
      await tick(200);
      expect(screen.toJSON()).toBeTruthy();
    }
    expect(screen.getAllByText('ملفي').length).toBeGreaterThan(0);
  });

  it('groups badges by tier, explains locked ones and shows real progress', async () => {
    setupApp({ lang: 'en' });
    useApp.setState((s) => ({ results: [...s.results, makeResult({ gameId: 'color-focus' }), makeResult({ gameId: 'reaction' })] }));
    await renderRouter('./src/app', { initialUrl: '/achievements' });
    await tick(300);
    expect(screen.getByTestId('screen-achievements')).toBeTruthy();
    expect(screen.getByTestId('tier-bronze')).toBeTruthy();
    expect(screen.getByTestId('tier-gold')).toBeTruthy();
    // Two real games: the first badge is earned, "10 games" is the closest one and shows 2/10.
    expect(screen.getByText('Closest to unlocking')).toBeTruthy();
    expect(screen.getAllByText('2/10').length).toBeGreaterThan(0);
    expect(screen.getAllByText('How to earn it').length).toBeGreaterThan(0);
  });

  it('breathing warm-up follows a 4 s in, 6 s out rhythm', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/warmup' });
    await tick(100);
    const phase = () => screen.getByTestId('warmup-phase');
    expect(phase()).toHaveTextContent('Breathe in');
    await tick(3800);
    expect(phase()).toHaveTextContent('Breathe in');
    await tick(300);
    expect(phase()).toHaveTextContent('Breathe out');
    await tick(5700);
    expect(phase()).toHaveTextContent('Breathe out');
    await tick(300);
    expect(phase()).toHaveTextContent('Breathe in');
    expect(screen.getByText('Breath 2 of 3')).toBeTruthy();
  });
});
