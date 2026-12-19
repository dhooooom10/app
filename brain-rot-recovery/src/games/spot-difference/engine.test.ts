import { accuracyOf, makeRounds, paramsFor, sameCell } from './engine';

describe('spot-difference engine', () => {
  it('scales grid and number of differences with level', () => {
    expect(paramsFor(1, false, 1)).toMatchObject({ grid: 3, diffs: 1 });
    expect(paramsFor(4, false, 1)).toMatchObject({ grid: 4, diffs: 2 });
    expect(paramsFor(10, false, 1)).toMatchObject({ grid: 5, diffs: 4 });
    expect(paramsFor(4, false, 1).kinds).not.toContain('rotation');
    expect(paramsFor(6, false, 1).kinds).toContain('rotation');
    expect(paramsFor(1, true, 1.5)).toMatchObject({ rounds: 2, limitMs: 90000 });
  });

  it.each([1, 2, 3, 5, 6, 8, 10])('level %i: exactly the listed cells differ', (level) => {
    const p = paramsFor(level, false, 1);
    for (const seed of [1, 2, 3, 4, 5]) {
      const rounds = makeRounds(p, seed * 31 + level);
      expect(makeRounds(p, seed * 31 + level)).toEqual(rounds);
      for (const r of rounds) {
        expect(new Set(r.diffs).size).toBe(p.diffs);
        r.top.forEach((cell, i) => expect(sameCell(cell, r.bottom[i])).toBe(!r.diffs.includes(i)));
      }
    }
  });

  it('uses every kind of change over many rounds at high level', () => {
    const kinds = new Set(makeRounds({ ...paramsFor(9, false, 1), rounds: 40 }, 9).flatMap((r) => r.kinds));
    expect([...kinds].sort()).toEqual(['added', 'color', 'missing', 'rotation', 'shape']);
  });

  it('penalises wrong taps', () => {
    expect(accuracyOf(6, 6, 0)).toBe(1);
    expect(accuracyOf(6, 6, 2)).toBeCloseTo(0.8);
    expect(accuracyOf(3, 6, 20)).toBe(0);
  });
});
