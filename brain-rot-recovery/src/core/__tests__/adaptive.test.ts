import { applyResult, initialState, levelDelta, playLevel, replayAdaptive, startingLevel } from '../adaptive';
import { makeResult } from '@/test-utils/factories';

describe('adaptive difficulty', () => {
  it('raises gradually after strong results', () => {
    let s = initialState(3);
    s = applyResult(s, 0.95);
    expect(s.level).toBe(3.5);
    s = applyResult(s, 0.95);
    expect(s.level).toBe(4.5); // consistent strength → full level
  });

  it('lowers gradually after many mistakes, never below 1', () => {
    let s = initialState(2);
    s = applyResult(s, 0.2);
    expect(s.level).toBe(1.5); // first bad result: half a level only
    s = applyResult(s, 0.2);
    expect(s.level).toBe(1);
    s = applyResult(s, 0.1);
    expect(s.level).toBe(1);
  });

  it('holds steady in the comfortable zone', () => {
    expect(levelDelta(initialState(5), 0.6)).toBe(0);
    expect(levelDelta(initialState(5), 0.75)).toBe(0.25);
  });

  it('slows climbing at high levels and caps at 10', () => {
    expect(levelDelta(initialState(8), 0.95)).toBe(0.25);
    let s = initialState(9.9);
    for (let i = 0; i < 5; i++) s = applyResult(s, 1);
    expect(s.level).toBe(10);
    expect(playLevel(s)).toBe(10);
  });

  it('one lucky result after a weak streak does not jump a full level', () => {
    let s = initialState(4);
    s = applyResult(s, 0.3);
    s = applyResult(s, 0.3);
    const before = s.level;
    s = applyResult(s, 0.9);
    expect(s.level - before).toBe(0.5);
  });

  it('new games start from sibling games, then baseline, then age default', () => {
    const states = { 'color-focus': { level: 6, plays: 3, recent: [] } };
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
    expect(st['color-focus']?.level).toBe(3.5);
    expect(st['color-focus']?.plays).toBe(2);
  });
});
