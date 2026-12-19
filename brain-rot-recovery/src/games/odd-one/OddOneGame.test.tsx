import { fireEvent, render, screen } from '@testing-library/react-native';

import { setupApp, tick } from '@/test-utils/render';

import { makeTrials, paramsFor } from './engine';
import { OddOneGame } from './OddOneGame';

const props = { seed: 99, timeScale: 1, short: false, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };

describe('OddOneGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('plays every trial and reports an honest outcome', async () => {
    const onFinish = jest.fn();
    await render(<OddOneGame {...props} level={3} onFinish={onFinish} />);
    const trials = makeTrials(paramsFor(3, false, 1), 99);
    for (let i = 0; i < trials.length; i++) {
      const t = trials[i];
      if (i < 9) await fireEvent.press(screen.getByTestId(`cell-${t.odd}`));
      else if (i < 11) await fireEvent.press(screen.getByTestId(`cell-${(t.odd + 1) % t.items.length}`));
      else await tick(paramsFor(3, false, 1).limitMs); // let the last one time out
      await tick(800);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0][0];
    expect(outcome).toMatchObject({ correct: 9, total: 12, details: { misses: 1 } });
    expect(outcome.reactionTimesMs).toHaveLength(9);
  });

  it('freezes the time limit while paused', async () => {
    const onFinish = jest.fn();
    const view = await render(<OddOneGame {...props} level={10} short onFinish={onFinish} />);
    await view.rerender(<OddOneGame {...props} level={10} short paused onFinish={onFinish} />);
    await tick(20000);
    expect(screen.queryByText('Time’s up')).toBeNull();
  });
});
