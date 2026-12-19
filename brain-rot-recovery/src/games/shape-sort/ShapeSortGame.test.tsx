import { fireEvent, render, screen } from '@testing-library/react-native';

import { setupApp, tick } from '@/test-utils/render';

import { answerFor, makeSession, paramsFor } from './engine';
import { ShapeSortGame } from './ShapeSortGame';

const props = { seed: 64, timeScale: 1, short: false, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };

describe('ShapeSortGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('shows rule changes and scores each sort', async () => {
    const onFinish = jest.fn();
    await render(<ShapeSortGame {...props} level={8} onFinish={onFinish} />);
    const p = paramsFor(8, false, 1);
    const session = makeSession(p, 64);
    let correct = 0;
    for (let i = 0; i < session.trials.length; i++) {
      const t = session.trials[i];
      expect(screen.getByTestId(`rule-${t.rule}`)).toBeTruthy();
      if (t.switched) {
        expect(screen.getByText(/New rule/)).toBeTruthy();
        await tick(p.bannerMs + 50);
      }
      const a = answerFor(session, t);
      const side = i % 5 === 4 ? (a === 'left' ? 'right' : 'left') : a;
      if (side === a) correct++;
      await fireEvent.press(screen.getByTestId(`bin-${side}`));
      await tick(700);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0][0];
    expect(outcome).toMatchObject({ correct, total: 24 });
    expect(outcome.reactionTimesMs).toHaveLength(correct);
  });

  it('ignores taps while the new-rule banner is shown', async () => {
    const onFinish = jest.fn();
    const p = paramsFor(10, true, 1);
    const session = makeSession(p, 64);
    await render(<ShapeSortGame {...props} level={10} short onFinish={onFinish} />);
    for (let i = 0; i < session.trials.length; i++) {
      const t = session.trials[i];
      if (t.switched) {
        await fireEvent.press(screen.getByTestId('bin-left'));
        await tick(p.bannerMs + 50);
      }
      await fireEvent.press(screen.getByTestId(`bin-${answerFor(session, t)}`));
      await tick(300);
    }
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ correct: p.trials, total: p.trials }));
  });
});
