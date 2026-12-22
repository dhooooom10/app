import { fireEvent, render, screen } from '@testing-library/react-native';

import type { RecordSummary } from '@/state/store';
import { makeResult } from '@/test-utils/factories';
import { setupApp } from '@/test-utils/render';

import { GameResultView } from '../GameResultView';

jest.setTimeout(30_000);

function summary(p: Partial<RecordSummary> & { record: RecordSummary['record'] }): RecordSummary {
  return { previousBest: null, isPersonalBest: false, levelBefore: 3, levelAfter: 3, ...p };
}

describe('GameResultView', () => {
  beforeEach(() => setupApp({ lang: 'en' }));

  it('shows accuracy and speed apart for a speed game, with an honest previous best', async () => {
    const record = makeResult({ gameId: 'reaction', accuracy: 0.9, meanRtMs: 420, score: 140 });
    await render(<GameResultView summary={summary({ record, previousBest: 160 })} badges={[]} actions={[{ label: 'Play again', onPress: () => {}, testID: 'result-again' }]} />);
    expect(screen.getByTestId('result-accuracy')).toHaveTextContent('90%');
    expect(screen.getByTestId('result-speed')).toBeTruthy();
    expect(screen.getByText('Accuracy and speed are measured separately. Speed only adds a little to the points.')).toBeTruthy();
    expect(screen.getByText('Your best here: 160 points')).toBeTruthy();
    expect(screen.queryByText('New personal best!')).toBeNull();
  });

  it('has no speed meter where speed does not count, and celebrates a badge with its tier', async () => {
    const record = makeResult({ gameId: 'memory-cards', accuracy: 0.7 });
    await render(<GameResultView summary={summary({ record, isPersonalBest: true, previousBest: 90 })} badges={['first-session']} actions={[]} />);
    expect(screen.queryByTestId('result-speed')).toBeNull();
    expect(screen.getByText('New personal best!')).toBeTruthy();
    // A new best replaces the "your best" line rather than repeating it.
    expect(screen.queryByText('Your best here: 90 points')).toBeNull();
    expect(screen.getByTestId('result-badge-first-session')).toBeTruthy();
    expect(screen.getByText('Badge unlocked · Bronze')).toBeTruthy();
  });

  it('lets a new badge take the room of the speed note on a short phone, and writes minutes with units', async () => {
    const { Dimensions } = jest.requireActual<typeof import('react-native')>('react-native');
    const before = Dimensions.get('window');
    Dimensions.set({ window: { ...before, width: 360, height: 640 }, screen: { ...before, width: 360, height: 640 } });
    try {
      const record = makeResult({ gameId: 'reaction', accuracy: 0.9, meanRtMs: 420, score: 140, durationMs: 72_000 });
      await render(<GameResultView summary={summary({ record, isPersonalBest: true })} badges={['first-session']} actions={[]} />);
      expect(screen.getByTestId('result-speed')).toBeTruthy();
      expect(screen.queryByTestId('result-speed-note')).toBeNull();
      expect(screen.getByTestId('result-badge-first-session')).toBeTruthy();
      expect(screen.getByText('1 min 12 s')).toBeTruthy();
      // Screen readers get whole words, not "min" and "s".
      expect(screen.getByLabelText('Time: 1 minute 12 seconds')).toBeTruthy();
    } finally {
      Dimensions.set({ window: before, screen: before });
    }
  });

  it('keeps the speed note on a short phone when there is no new badge', async () => {
    const { Dimensions } = jest.requireActual<typeof import('react-native')>('react-native');
    const before = Dimensions.get('window');
    Dimensions.set({ window: { ...before, width: 360, height: 640 }, screen: { ...before, width: 360, height: 640 } });
    try {
      const record = makeResult({ gameId: 'reaction', accuracy: 0.9, meanRtMs: 420, score: 140 });
      await render(<GameResultView summary={summary({ record })} badges={[]} actions={[]} />);
      expect(screen.getByTestId('result-speed-note')).toBeTruthy();
    } finally {
      Dimensions.set({ window: before, screen: before });
    }
  });

  it('offers a suggested next game when given one', async () => {
    const onPress = jest.fn();
    await render(<GameResultView summary={summary({ record: makeResult({ gameId: 'color-focus' }) })} badges={[]} actions={[]} suggestion={{ gameId: 'number-memory', onPress }} />);
    await fireEvent.press(screen.getByTestId('result-suggestion'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
