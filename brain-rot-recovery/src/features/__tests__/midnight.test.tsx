import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { useToday } from '../hooks';

/** Edge case: the app is left open over midnight; Today must switch to the new day by itself. */
function Probe() {
  return <Text testID="day">{useToday()}</Text>;
}

describe('useToday', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 21, 23, 59, 30));
  });
  afterEach(() => jest.useRealTimers());

  it('rolls over to the new day within a minute of midnight, without reopening the app', async () => {
    await render(<Probe />);
    expect(screen.getByTestId('day').props.children).toBe('2026-12-21');
    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });
    expect(screen.getByTestId('day').props.children).toBe('2026-12-22');
  });
});
