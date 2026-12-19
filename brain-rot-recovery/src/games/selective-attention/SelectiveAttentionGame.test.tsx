import { fireEvent, render, screen } from '@testing-library/react-native';

import { setupApp, tick } from '@/test-utils/render';

import { makeRounds, paramsFor, targetIndexes } from './engine';
import { SelectiveAttentionGame } from './SelectiveAttentionGame';

const props = { seed: 11, timeScale: 1, short: false, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };

describe('SelectiveAttentionGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('counts hits and false alarms across rounds', async () => {
    const onFinish = jest.fn();
    await render(<SelectiveAttentionGame {...props} level={4} onFinish={onFinish} />);
    const p = paramsFor(4, false, 1);
    const rounds = makeRounds(p, 11);
    let hits = 0;
    for (let r = 0; r < rounds.length; r++) {
      const targets = targetIndexes(rounds[r]);
      if (r === 0) {
        // one false alarm, then all targets
        const lure = rounds[r].items.findIndex((_, i) => !targets.includes(i));
        await fireEvent.press(screen.getByTestId(`sa-item-${lure}`));
      }
      const toTap = r === rounds.length - 1 ? targets.slice(0, 2) : targets;
      for (const i of toTap) await fireEvent.press(screen.getByTestId(`sa-item-${i}`));
      hits += toTap.length;
      if (r === rounds.length - 1) await fireEvent.press(screen.getByTestId('sa-done'));
      await tick(1500);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0][0];
    const total = p.targets * rounds.length;
    expect(outcome).toMatchObject({ correct: hits, total, details: { falseAlarms: 1 } });
    expect(outcome.accuracy).toBeCloseTo((hits - 0.5) / total);
    expect(outcome.reactionTimesMs).toHaveLength(rounds.length - 1);
  });

  it('ends a round when time runs out', async () => {
    const onFinish = jest.fn();
    await render(<SelectiveAttentionGame {...props} level={1} short onFinish={onFinish} />);
    await tick(3 * (25000 + 1500), 500);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ correct: 0, total: 9, accuracy: 0 }));
  });
});
