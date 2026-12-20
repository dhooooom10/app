import { CATALOG } from '@/core/catalog';
import type { ChallengeStatus, DailyKind } from '@/core/challenges';
import type { DailyPlan } from '@/core/plan';
import { GAME_IDS, type ResultRecord } from '@/core/types';

import { featuredGame } from '../featured';

const day = '2026-12-20';
const ch = (kind: DailyKind, skill?: 'focus' | 'memory' | 'logic' | 'speed'): ChallengeStatus<DailyKind> => ({ id: kind, kind, skill, target: 1, current: 0, done: false });
const plan: DailyPlan = {
  date: day,
  slots: [
    { skill: 'focus', gameId: 'color-focus' },
    { skill: 'memory', gameId: 'memory-cards' },
    { skill: 'logic', gameId: 'mental-math' },
    { skill: 'speed', gameId: 'reaction' },
    { skill: 'deep', gameId: 'read-remember' },
  ],
};
const progress = (done: boolean[]) => ({ done, completed: done.filter(Boolean).length, total: done.length, next: done.indexOf(false) === -1 ? null : done.indexOf(false), minutes: 0 });
const all = [...GAME_IDS];

describe('featured game for the daily challenge', () => {
  it('features the next unfinished plan slot when the challenge is to finish the plan', () => {
    const f = featuredGame(day, ch('complete-plan'), plan, progress([true, false, false, false, false]), [], null, all);
    expect(f).toEqual({ gameId: 'memory-cards', skill: 'memory', slot: 1 });
  });

  it('features a game of the challenge skill, from the plan when possible', () => {
    expect(featuredGame(day, ch('accuracy-skill', 'logic'), plan, progress([false, false, false, false, false]), [], null, all)).toMatchObject({ gameId: 'mental-math', slot: 2 });
    const off = featuredGame(day, ch('accuracy-skill', 'logic'), plan, progress([false, false, true, false, false]), [], null, all);
    expect(off && CATALOG[off.gameId].skill).toBe('logic');
    expect(off?.slot).toBeNull();
  });

  it('features a never-played game for "try something new", leaning to the person\'s goal', () => {
    const played: Pick<ResultRecord, 'gameId'>[] = [{ gameId: 'sustained-attention' }];
    const f = featuredGame(day, ch('try-new'), plan, progress([false, false, false, false, false]), played as ResultRecord[], 'calm', all);
    expect(f && CATALOG[f.gameId].skill).toBe('deep');
    expect(f?.gameId).not.toBe('sustained-attention');
  });

  it('gives the same answer all day', () => {
    const a = featuredGame(day, ch('try-new'), undefined, null, [], null, all);
    const b = featuredGame(day, ch('try-new'), undefined, null, [], null, all);
    expect(a).toEqual(b);
  });

  it('returns nothing when no game is available', () => {
    expect(featuredGame(day, ch('deep-focus'), plan, null, [], null, [])).toBeNull();
  });
});
