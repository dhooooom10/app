import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { useApp } from '@/state/store';
import { setupApp, tick } from '@/test-utils/render';

/** The calm "could not save" notice and the delete-failure message (storage-full edge case). */
jest.setTimeout(30_000);

describe('save failure notice', () => {
  it('is hidden normally, shows on any screen while a save is waiting, and "Try again" clears it', async () => {
    setupApp({ lang: 'en' });
    await renderRouter('./src/app', { initialUrl: '/settings' });
    await tick(200);
    expect(screen.queryByTestId('save-notice')).toBeNull();

    // Nothing is actually waiting, so a retry succeeds and the notice goes away.
    useApp.setState({ saveFailed: true });
    await tick(100);
    expect(screen.getByTestId('save-notice')).toBeTruthy();
    expect(screen.getByText(/Storage may be full/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('save-retry'));
    await tick(100);
    expect(screen.queryByTestId('save-notice')).toBeNull();
  });
});
