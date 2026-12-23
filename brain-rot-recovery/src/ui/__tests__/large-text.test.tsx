import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { GameResultView } from '@/games/GameResultView';
import { updateSettings } from '@/state/store';
import { makeResult } from '@/test-utils/factories';
import { setupApp } from '@/test-utils/render';
import { MAX_FONT_SCALE } from '@/theme';

import { Text } from '../Text';

/**
 * Large text (round 12, P2): the system text size is honoured up to 2× on top of the in-app size, the figures on a
 * result stack instead of being cut off, and the accuracy ring grows so its figure fits inside.
 */
jest.setTimeout(30_000);

const { Dimensions } = jest.requireActual<typeof import('react-native')>('react-native');

async function renderResult() {
  const record = makeResult({ gameId: 'reaction', accuracy: 0.9, meanRtMs: 420, score: 140, durationMs: 72_000 });
  await render(
    <GameResultView summary={{ record, previousBest: null, isPersonalBest: false, levelBefore: 3, levelAfter: 3 }} badges={[]} actions={[]} />,
  );
}
const figuresDirection = () => StyleSheet.flatten(screen.getByTestId('result-stats-figures').props.style).flexDirection;
const ringSize = () => StyleSheet.flatten(screen.getByTestId('result-ring').props.style).width;

describe('large text', () => {
  beforeEach(() => setupApp({ lang: 'en' }));

  it('lets the system text size grow to 2×', async () => {
    expect(MAX_FONT_SCALE).toBe(2);
    await render(<Text testID="t">Hello</Text>);
    expect(screen.getByTestId('t').props.maxFontSizeMultiplier).toBe(2);
  });

  it('keeps figures in columns and the ring at its size at normal text', async () => {
    await renderResult();
    expect(figuresDirection()).toBe('row');
    expect(ringSize()).toBe(132);
  });

  it('stacks the figures and grows the ring with in-app extra large text and a large system size', async () => {
    const before = Dimensions.get('window');
    Dimensions.set({ window: { ...before, fontScale: 1.6 }, screen: { ...before, fontScale: 1.6 } });
    try {
      updateSettings({ textScale: 1.3 });
      await renderResult();
      expect(figuresDirection()).toBe('column');
      expect(ringSize()).toBe(198); // 132 × 1.5, the most it grows
    } finally {
      Dimensions.set({ window: before, screen: before });
    }
  });
});
