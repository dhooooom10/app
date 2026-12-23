import { applyResult, initialState, levelDelta, playLevel, replayAdaptive, startingLevel, type AdaptState } from '../adaptive';
import { makeResult } from '@/test-utils/factories';

const play = (s: AdaptState, ...performances: number[]) => performances.reduce(applyResult, s);

describe('adaptive difficulty: two in a row, up or down', () => {
  it('rises one level after two strong results in a row, not after one', () => {
    let s = applyResult(initialState(3), 0.95);
    expect(s.level).toBe(3);
    s = applyResult(s, 0.9);
    expect(s.level).toBe(4);
  });

  it('starts counting again after each step', () => {
    const s = play(initialState(3), 0.95, 0.95, 0.95);
    expect(s.level).toBe(4); // the third strong result is the first of a new pair
    expect(play(s, 0.95).level).toBe(5);
  });

  it('falls one level after two weak results in a row, not after one, never below 1', () => {
    let s = applyResult(initialState(3), 0.3);
    expect(s.level).toBe(3);
    s = applyResult(s, 0.5);
    expect(s.level).toBe(2);
    expect(play(s, 0.1, 0.1, 0.1, 0.1).level).toBe(1);
  });

  it('a result in the comfortable zone holds the level and breaks either run', () => {
    expect(levelDelta(initialState(5), 0.6)).toBe(0);
    expect(levelDelta(initialState(5), 0.8)).toBe(0);
    expect(play(initialState(5), 0.95, 0.7, 0.95).level).toBe(5);
    expect(play(initialState(5), 0.3, 0.7, 0.3).level).toBe(5);
  });

  it('a strong result after a weak one is not a pair', () => {
    expect(play(initialState(4), 0.3, 0.9).level).toBe(4);
    expect(play(initialState(4), 0.9, 0.3).level).toBe(4);
  });

  it('uses the same rule at the top of the scale and caps at 10', () => {
    expect(play(initialState(8), 0.95, 0.95).level).toBe(9);
    const s = play(initialState(9), 1, 1, 1, 1, 1);
    expect(s.level).toBe(10);
    expect(playLevel(s)).toBe(10);
  });

  it('new games start from sibling games, then baseline, then age default', () => {
    const states = { 'color-focus': { level: 6, plays: 3, run: 0 } };
    expect(startingLevel('odd-one', states, {}, 2)).toBe(5);
    expect(startingLevel('memory-cards', states, { memory: 4 }, 2)).toBe(4);
    expect(startingLevel('reaction', states, {}, 1)).toBe(1);
  });

  it('replay ignores assessment results and follows played levels', () => {
    const rs = [
      makeResult({ gameId: 'reaction', context: 'assessment', level: 3, performance: 1 }),
      makeResult({ gameId: 'color-focus', level: 2, performance: 0.95 }),
      makeResult({ gameId: 'color-focus', level: 2, performance: 0.95 }),
    ];
    const st = replayAdaptive(rs, {}, 2);
    expect(st.reaction).toBeUndefined();
    expect(st['color-focus']?.level).toBe(3);
    expect(st['color-focus']?.plays).toBe(2);
  });
});
