import { fireEvent, render, screen } from '@testing-library/react-native';

import { ErrorBoundary } from '@/app/_layout';
import { setupApp } from '@/test-utils/render';

/** A screen that crashes while drawing shows a calm message with "Try again", never a blank screen. */
describe('root error boundary', () => {
  it('explains calmly in Arabic and English and retries on request', async () => {
    for (const [lang, body] of [
      ['en', /Your saved progress is safe/],
      ['ar', /تقدمك المحفوظ بأمان/],
    ] as const) {
      setupApp({ lang });
      const retry = jest.fn(() => Promise.resolve());
      const view = await render(<ErrorBoundary error={new Error('boom')} retry={retry} />);
      expect(screen.getByTestId('error-screen')).toBeTruthy();
      expect(screen.getByText(body)).toBeTruthy();
      await fireEvent.press(screen.getByTestId('error-retry'));
      expect(retry).toHaveBeenCalledTimes(1);
      view.unmount();
    }
  });
});
