import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { makeSequence, nextLength, paramsFor, playbackDuration } from './engine';
import { SequenceMemoryGame } from './SequenceMemoryGame';

const base = { timeScale: 1, paused: false, reduceMotion: true, area: { width: 360, height: 620 } };

describe('SequenceMemoryGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('plays back, accepts the repeat and gives prefix credit after a mistake', async () => {
    const onFinish = jest.fn();
    const level = 4;
    const seed = 77;
    await renderUI(<SequenceMemoryGame {...base} short level={level} seed={seed} onFinish={onFinish} />);
    const p = paramsFor(level, true, 1);

    let length = p.startLength;
    const credits: number[] = [];
    for (let r = 0; r < p.rounds; r++) {
      const seq = makeSequence(p, seed, r, length);
      // taps during playback are ignored
      await fireEvent.press(screen.getByTestId(`pad-${seq[0]}`));
      await tick(playbackDuration(p, length));
      expect(screen.getByText('Tap the same order')).toBeTruthy();
      const perfect = r !== 1;
      const steps = perfect ? seq.length : 2;
      for (let k = 0; k < steps; k++) await fireEvent.press(screen.getByTestId(`pad-${seq[k]}`));
      if (!perfect) await fireEvent.press(screen.getByTestId(`pad-${(seq[2] + 1) % p.pads}`));
      credits.push(perfect ? 1 : 2 / length);
      await tick(perfect ? 800 : 1600);
      length = nextLength(p, length, perfect);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const out = onFinish.mock.calls[0][0];
    expect(out).toMatchObject({ correct: 3, total: 4 });
    expect(out.accuracy).toBeCloseTo(credits.reduce((a, b) => a + b, 0) / 4);
  });
});
