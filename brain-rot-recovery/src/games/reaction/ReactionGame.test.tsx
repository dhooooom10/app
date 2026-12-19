import { fireEvent, render, screen } from '@testing-library/react-native';

import { setupApp, tick } from '@/test-utils/render';

import { makeTrials, paramsFor } from './engine';
import { ReactionGame } from './ReactionGame';

const props = { seed: 17, timeScale: 1, short: true, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };
const pressIn = (id: string) => fireEvent(screen.getByTestId(id), 'pressIn');

describe('ReactionGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('simple mode: measures reaction times and punishes false starts', async () => {
    const onFinish = jest.fn();
    await render(<ReactionGame {...props} level={1} onFinish={onFinish} />);
    const trials = makeTrials(paramsFor(1, true, 1), 17);
    for (let i = 0; i < trials.length; i++) {
      if (i === 0) {
        await pressIn('reaction-zone'); // false start
        expect(screen.getByText('Too soon')).toBeTruthy();
        await tick(1100);
        continue;
      }
      await tick(trials[i].waitMs);
      expect(screen.getByText('Tap!')).toBeTruthy();
      await tick(300);
      await pressIn('reaction-zone');
      await tick(800);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0][0];
    expect(outcome).toMatchObject({ correct: 9, total: 10, details: { falseStarts: 1 } });
    expect(outcome.reactionTimesMs).toHaveLength(9);
    for (const rt of outcome.reactionTimesMs) expect(rt).toBeGreaterThanOrEqual(300);
  });

  it('go/no-go: holding back on red is correct, tapping it is not', async () => {
    const onFinish = jest.fn();
    await render(<ReactionGame {...props} level={6} onFinish={onFinish} />);
    const p = paramsFor(6, true, 1);
    const trials = makeTrials(p, 17);
    let expected = 0;
    let tappedRed = false;
    for (const t of trials) {
      await tick(t.waitMs);
      if (t.go) {
        await pressIn('reaction-zone');
        expected++;
        await tick(800);
      } else if (!tappedRed) {
        expect(screen.getByText('Don’t tap')).toBeTruthy();
        await pressIn('reaction-zone');
        tappedRed = true;
        await tick(1100);
      } else {
        await tick(p.noGoWindowMs + 800);
        expected++;
      }
    }
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ correct: expected, total: p.trials, details: expect.objectContaining({ commissions: 1 }) }));
  });

  it('choice mode: the signal side matters', async () => {
    const onFinish = jest.fn();
    await render(<ReactionGame {...props} level={9} onFinish={onFinish} />);
    const p = paramsFor(9, true, 1);
    const trials = makeTrials(p, 17);
    let expected = 0;
    for (let i = 0; i < trials.length; i++) {
      const t = trials[i];
      await tick(t.waitMs);
      if (!t.go) {
        await tick(p.noGoWindowMs + 1100);
        expected++;
        continue;
      }
      const side = i === 0 ? (t.side === 'left' ? 'right' : 'left') : t.side!;
      await pressIn(`reaction-${side}`);
      if (i !== 0) expected++;
      await tick(1100);
    }
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ correct: expected, total: p.trials, details: expect.objectContaining({ wrongSide: 1 }) }));
  });
});
