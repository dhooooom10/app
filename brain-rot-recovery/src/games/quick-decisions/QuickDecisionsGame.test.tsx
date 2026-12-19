import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { makeTrials, paramsFor } from './engine';
import { QuickDecisionsGame } from './QuickDecisionsGame';

const base = { timeScale: 1, paused: false, reduceMotion: true, area: { width: 360, height: 620 } };

describe('QuickDecisionsGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('answers, times out and reports reaction times of correct answers', async () => {
    const onFinish = jest.fn();
    const level = 5;
    const seed = 64;
    await renderUI(<QuickDecisionsGame {...base} short level={level} seed={seed} onFinish={onFinish} />);
    const p = paramsFor(level, true, 1);
    const trials = makeTrials(p, seed);

    for (let i = 0; i < trials.length; i++) {
      const truth = trials[i].truth;
      if (i === 0) {
        // let the first trial time out
        await tick(p.limitMs);
        expect(screen.getByText('Time’s up')).toBeTruthy();
        await tick(600);
        continue;
      }
      await tick(300);
      const choice = i === 1 ? !truth : truth;
      await fireEvent.press(screen.getByTestId(choice ? 'qd-true' : 'qd-false'));
      // a second tap during feedback is ignored
      await fireEvent.press(screen.getByTestId(choice ? 'qd-true' : 'qd-false'));
      await tick(choice === truth ? 300 : 600);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const out = onFinish.mock.calls[0][0];
    expect(out).toMatchObject({ correct: 10, total: 12, details: { timeouts: 1 } });
    expect(out.reactionTimesMs).toHaveLength(10);
    for (const rt of out.reactionTimesMs) expect(rt).toBeGreaterThanOrEqual(300);
  });
});
