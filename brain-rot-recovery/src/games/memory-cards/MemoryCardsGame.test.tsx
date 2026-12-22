import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { makeDeck, paramsFor } from './engine';
import { MemoryCardsGame } from './MemoryCardsGame';

const base = { timeScale: 1, short: false, paused: false, reduceMotion: true, area: { width: 360, height: 620 } };

describe('MemoryCardsGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('plays to the end and reports pairs, turns and flips', async () => {
    const onFinish = jest.fn();
    const onProgress = jest.fn();
    await renderUI(<MemoryCardsGame {...base} level={3} seed={42} onFinish={onFinish} onProgress={onProgress} />);
    const deck = makeDeck(paramsFor(3, false, 1), 42);

    // one wrong turn first
    const other = deck.findIndex((c) => c.pair !== deck[0].pair);
    await fireEvent.press(screen.getByTestId('card-0'));
    await fireEvent.press(screen.getByTestId(`card-${other}`));
    expect(screen.getByLabelText(/Card 1: /)).toBeTruthy();
    await tick(800);
    expect(screen.getByLabelText('Card 1, face down')).toBeTruthy();

    const done = new Set<number>();
    for (let i = 0; i < deck.length; i++) {
      if (done.has(i)) continue;
      const mate = deck.findIndex((c, j) => j !== i && c.pair === deck[i].pair);
      done.add(i).add(mate);
      await fireEvent.press(screen.getByTestId(`card-${i}`));
      await fireEvent.press(screen.getByTestId(`card-${mate}`));
    }
    await tick(600);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toMatchObject({ correct: 5, total: 6, attempts: 12, accuracy: 1 });
    expect(onProgress).toHaveBeenLastCalledWith(5, 5);
  });

  it('shows all cards first on easy levels and ignores taps meanwhile', async () => {
    const onFinish = jest.fn();
    await renderUI(<MemoryCardsGame {...base} level={1} seed={5} onFinish={onFinish} />);
    expect(screen.getByText('Memorise')).toBeTruthy();
    expect(screen.queryAllByLabelText(/face down/)).toHaveLength(0);
    await fireEvent.press(screen.getByTestId('card-0'));
    await tick(2100);
    expect(screen.getAllByLabelText(/face down/)).toHaveLength(6);
  });
});
