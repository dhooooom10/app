import { makeTrials, paramsFor, sameRow } from './engine';

describe('symbol-match engine', () => {
  it('scales symbols, kind of differences and time with level', () => {
    expect(paramsFor(1, false, 1)).toMatchObject({ count: 2, kinds: ['shape'] });
    expect(paramsFor(5, false, 1)).toMatchObject({ count: 4, kinds: ['rotation', 'swap'] });
    expect(paramsFor(10, false, 1)).toMatchObject({ count: 7, kinds: ['ringGap', 'color'], ringDelta: 45 });
    expect(paramsFor(8, false, 1).ringDelta).toBe(90);
    expect(paramsFor(10, false, 1).limitMs).toBe(2500);
    expect(paramsFor(2, false, 1.6).limitMs).toBe(7200);
    expect(paramsFor(2, true, 1).trials).toBe(12);
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])('level %i: half same, and "different" rows really differ', (level) => {
    const p = paramsFor(level, false, 1);
    for (const seed of [1, 2, 3]) {
      const trials = makeTrials(p, seed * 1000 + level);
      expect(makeTrials(p, seed * 1000 + level)).toEqual(trials);
      expect(trials.filter((t) => t.same)).toHaveLength(10);
      for (const t of trials) {
        expect(t.top).toHaveLength(p.count);
        expect(t.bottom).toHaveLength(p.count);
        expect(sameRow(t.top, t.bottom)).toBe(t.same);
        if (!t.same) {
          expect(p.kinds).toContain(t.diff);
          expect(t.changed.length).toBeGreaterThan(0);
        }
      }
    }
  });
});
