import { fireEvent, render, screen } from '@testing-library/react-native';

import { setupApp, tick } from '@/test-utils/render';

import { answerFor, makeTrials, paramsFor } from './engine';
import { NumberCompareGame } from './NumberCompareGame';

const props = { seed: 31, timeScale: 1, short: false, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };

describe('NumberCompareGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('follows the cue and reports correct answers with reaction times', async () => {
    const onFinish = jest.fn();
    await render(<NumberCompareGame {...props} level={8} onFinish={onFinish} />);
    const trials = makeTrials(paramsFor(8, false, 1), 31);
    for (let i = 0; i < trials.length; i++) {
      const t = trials[i];
      expect(screen.getByTestId(`cue-${t.ask}`)).toBeTruthy();
      expect(screen.getByText(t.pair[0].text)).toBeTruthy();
      const a = answerFor(t);
      await fireEvent.press(screen.getByTestId(`num-${i < 16 ? a : 1 - a}`));
      await tick(700);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0][0];
    expect(outcome).toMatchObject({ correct: 16, total: 20 });
    expect(outcome.reactionTimesMs).toHaveLength(16);
  });
});
