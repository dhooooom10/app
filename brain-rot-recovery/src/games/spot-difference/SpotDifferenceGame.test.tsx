import { fireEvent, render, screen } from '@testing-library/react-native';

import { setupApp, tick } from '@/test-utils/render';

import { makeRounds, paramsFor } from './engine';
import { SpotDifferenceGame } from './SpotDifferenceGame';

const props = { seed: 21, timeScale: 1, short: false, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };

describe('SpotDifferenceGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('finds differences, counts wrong taps and supports "Show me"', async () => {
    const onFinish = jest.fn();
    await render(<SpotDifferenceGame {...props} level={6} onFinish={onFinish} />);
    const p = paramsFor(6, false, 1);
    const rounds = makeRounds(p, 21);
    // round 1: a wrong tap, then everything
    const wrong = rounds[0].top.findIndex((_, i) => !rounds[0].diffs.includes(i));
    await fireEvent.press(screen.getByTestId(`sd-cell-${wrong}`));
    for (const i of rounds[0].diffs) await fireEvent.press(screen.getByTestId(`sd-cell-${i}`));
    await tick(1000);
    // round 2: one difference, then give up
    await fireEvent.press(screen.getByTestId(`sd-cell-${rounds[1].diffs[0]}`));
    await fireEvent.press(screen.getByTestId('sd-show'));
    await tick(2000);
    // round 3: let the time run out
    await tick(p.limitMs + 2000, 1000);
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0][0];
    const found = p.diffs + 1;
    expect(outcome).toMatchObject({ correct: found, total: p.diffs * 3, details: { wrongTaps: 1 } });
    expect(outcome.accuracy).toBeCloseTo((found / (p.diffs * 3)) * 0.9);
    expect(outcome.reactionTimesMs).toHaveLength(found);
  });
});
