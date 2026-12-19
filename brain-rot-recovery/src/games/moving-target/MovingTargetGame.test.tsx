import { fireEvent, render, screen } from '@testing-library/react-native';

import { setupApp, tick } from '@/test-utils/render';

import { makeRounds, movementMs, paramsFor } from './engine';
import { MovingTargetGame } from './MovingTargetGame';

const props = { seed: 5, timeScale: 1, short: true, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };

describe('MovingTargetGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('highlights, moves, then scores the selected balls', async () => {
    const onFinish = jest.fn();
    await render(<MovingTargetGame {...props} level={3} onFinish={onFinish} />);
    const p = paramsFor(3, true, 1);
    const rounds = makeRounds(p, 5);
    for (let r = 0; r < rounds.length; r++) {
      expect(screen.getByText('Remember the 2 highlighted balls')).toBeTruthy();
      await tick(p.highlightMs + movementMs(p) + 200, 200);
      expect(screen.getByText('Tap the 2 balls you followed')).toBeTruthy();
      const [a, b] = rounds[r].targets;
      const wrong = [...Array(p.balls).keys()].find((i) => !rounds[r].targets.includes(i))!;
      await fireEvent.press(screen.getByTestId(`ball-${a}`));
      await fireEvent.press(screen.getByTestId(`ball-${r === 0 ? wrong : b}`));
      await tick(1600);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toMatchObject({ correct: 2 * rounds.length - 1, total: 2 * rounds.length });
  });

  it('restarts the round from the highlight when paused mid-movement', async () => {
    const onFinish = jest.fn();
    const view = await render(<MovingTargetGame {...props} level={1} onFinish={onFinish} />);
    const p = paramsFor(1, true, 1);
    await tick(p.highlightMs + 1000);
    expect(screen.getByText('Watch carefully…')).toBeTruthy();
    await view.rerender(<MovingTargetGame {...props} level={1} paused onFinish={onFinish} />);
    await tick(10000);
    await view.rerender(<MovingTargetGame {...props} level={1} onFinish={onFinish} />);
    await tick(200);
    expect(screen.getByText('Remember the highlighted ball')).toBeTruthy();
  });
});
