import { CATALOG } from '@/core/catalog';
import { evaluate } from '@/core/scoring';
import { GAME_IDS } from '@/core/types';

import { speedShare } from '../resultView';

describe('speedShare', () => {
  it('equals the speed score used for points, for every game, reaction time and time scale', () => {
    for (const id of GAME_IDS) {
      for (const timeScale of [1, 1.3, 1.5]) {
        for (const rt of [150, 400, 900, 2500, 9000, 40000]) {
          const ev = evaluate(CATALOG[id], { correct: 8, total: 10, durationMs: 60_000, reactionTimesMs: [rt, rt] }, 3, timeScale);
          expect(speedShare(id, ev.meanRtMs, timeScale)).toBe(ev.speedScore);
        }
      }
    }
  });

  it('is null when speed does not count', () => {
    expect(speedShare('memory-cards', 500, 1)).toBeNull();
    expect(speedShare('reaction', null, 1)).toBeNull();
  });
});
