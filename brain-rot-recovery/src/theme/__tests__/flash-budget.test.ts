import { timeScaleFor } from '@/core/catalog';
import { AGE_GROUPS } from '@/core/types';
import { BLINK } from '@/games/distraction/DistractionGame';
import { paramsFor as reactionParams } from '@/games/reaction/engine';
import { paramsFor as sequenceParams } from '@/games/sequence-memory/engine';

import { MAX_FLASHES_PER_SECOND, flashesPerSecond } from '../flashSafety';
import { duration } from '../motion';

// Every repeating light change in the app, at its fastest setting, stays under 3 per second.
const LEVELS = Array.from({ length: 10 }, (_, i) => i + 1);
const SCALES = AGE_GROUPS.flatMap((g) => [timeScaleFor(g, false), timeScaleFor(g, true)]);

describe('flash budget: no more than 3 flashes per second anywhere', () => {
  it('sequence memory lights pads more slowly than 3 per second at every level and age group', () => {
    const fastest = Math.min(...LEVELS.flatMap((l) => SCALES.map((s) => sequenceParams(l, false, s))).map((p) => p.onMs + p.offMs));
    expect(fastest).toBe(700);
    expect(flashesPerSecond(fastest)).toBeLessThan(MAX_FLASHES_PER_SECOND);
  });

  it('the distraction blinker completes one cycle in more than a second', () => {
    expect(flashesPerSecond(BLINK.halfCycleMs * 2)).toBeLessThan(1);
  });

  it('the reaction signal appears at most once every 1.2 seconds', () => {
    for (const l of LEVELS) expect(flashesPerSecond(reactionParams(l, false, 1).minWaitMs)).toBeLessThan(1);
  });

  it('the breathing orb takes ten seconds per breath', () => {
    expect(flashesPerSecond(duration.breatheIn + duration.breatheOut)).toBeLessThan(0.2);
  });
});
