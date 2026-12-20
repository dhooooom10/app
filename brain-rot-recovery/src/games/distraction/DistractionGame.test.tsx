import { fireEvent, render, screen } from '@testing-library/react-native';

import { setupApp, tick } from '@/test-utils/render';
import { flashesPerSecond, isFlashSafe, MAX_FLASHES_PER_SECOND } from '@/theme/flashSafety';

import { BLINK, DistractionGame } from './DistractionGame';
import { makeTrials, paramsFor } from './engine';

const props = { seed: 8, timeScale: 1, short: true, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };

describe('DistractionGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('responds to the middle arrow and ignores pop-ups', async () => {
    const onFinish = jest.fn();
    await render(<DistractionGame {...props} level={7} onFinish={onFinish} />);
    const trials = makeTrials(paramsFor(7, true, 1), 8);
    for (let i = 0; i < trials.length; i++) {
      await tick(500);
      const t = trials[i];
      const answer = i < 10 ? t.center : t.center === 'left' ? 'right' : 'left';
      await fireEvent.press(screen.getByTestId(`resp-${answer}`));
      await tick(600);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0][0];
    expect(outcome).toMatchObject({ correct: 10, total: 12 });
    expect(outcome.reactionTimesMs).toHaveLength(10);
  });

  it('counts an unanswered trial as a miss', async () => {
    const onFinish = jest.fn();
    await render(<DistractionGame {...props} level={1} onFinish={onFinish} />);
    const p = paramsFor(1, true, 1);
    await tick(p.trials * (p.gapMs + p.limitMs + 600), 200);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ correct: 0, total: 12, details: expect.objectContaining({ misses: 12 }) }));
  });
});

describe('DistractionGame (photosensitivity)', () => {
  it('pulses its pop-ups well under 3 flashes a second, without deep fades', () => {
    const cycle = BLINK.halfCycleMs * 2;
    expect(flashesPerSecond(cycle)).toBeLessThan(MAX_FLASHES_PER_SECOND);
    expect(isFlashSafe(cycle, BLINK.dimOpacity)).toBe(true);
  });
});
