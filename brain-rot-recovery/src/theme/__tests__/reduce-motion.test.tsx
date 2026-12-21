import { render } from '@testing-library/react-native';
import { Animated } from 'react-native';

import { BLINK, DistractionGame } from '@/games/distraction/DistractionGame';
import { paramsFor as movingParams } from '@/games/moving-target/engine';
import { setupApp, tick } from '@/test-utils/render';

const props = { seed: 8, timeScale: 1, short: true, paused: false, level: 10, area: { width: 360, height: 620 }, onFinish: jest.fn() };

/** Plays enough of the hardest level for pop-up blinkers to appear and reports whether any looped. */
async function blinkerLoops(reduceMotion: boolean): Promise<number> {
  const loop = jest.spyOn(Animated, 'loop');
  const view = await render(<DistractionGame {...props} reduceMotion={reduceMotion} />);
  await tick(BLINK.halfCycleMs * 20);
  const calls = loop.mock.calls.length;
  await view.unmount();
  loop.mockRestore();
  return calls;
}

describe('reduce motion', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('stops the distraction pop-ups from pulsing', async () => {
    expect(await blinkerLoops(false)).toBeGreaterThan(0);
    expect(await blinkerLoops(true)).toBe(0);
  });

  it('slows moving targets by 60% at every level', () => {
    for (let l = 1; l <= 10; l++) expect(movingParams(l, false, 1, true).segMs / movingParams(l, false, 1, false).segMs).toBeCloseTo(1.6, 1);
  });
});
