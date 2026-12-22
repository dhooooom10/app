import { fireEvent, render, screen } from '@testing-library/react-native';

import { setupApp, tick } from '@/test-utils/render';

import { makeTrials, paramsFor } from './engine';
import { SymbolMatchGame } from './SymbolMatchGame';

const props = { seed: 45, timeScale: 1, short: true, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };

describe('SymbolMatchGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('scores same / different answers', async () => {
    const onFinish = jest.fn();
    await render(<SymbolMatchGame {...props} level={6} onFinish={onFinish} />);
    const trials = makeTrials(paramsFor(6, true, 1), 45);
    for (let i = 0; i < trials.length; i++) {
      const right = trials[i].same;
      const answer = i === 3 ? !right : right;
      await fireEvent.press(screen.getByTestId(answer ? 'ans-same' : 'ans-diff'));
      await tick(1100);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0][0];
    expect(outcome).toMatchObject({ correct: 11, total: 12 });
    expect(outcome.reactionTimesMs).toHaveLength(11);
  });

  it('renders in Arabic', async () => {
    setupApp({ lang: 'ar' });
    await render(<SymbolMatchGame {...props} level={1} onFinish={jest.fn()} />);
    expect(screen.getByText('هل الصفّان متطابقان تماماً؟')).toBeTruthy();
  });
});
