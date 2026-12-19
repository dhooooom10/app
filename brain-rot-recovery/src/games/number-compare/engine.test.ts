import { answerFor, compare, makeTrials, paramsFor, type NumVal } from './engine';

const value = (v: NumVal) => v.num / v.den;

describe('number-compare engine', () => {
  it('moves from digits to fractions and tightens the time limit', () => {
    expect(paramsFor(1, false, 1).kind).toBe('digit');
    expect(paramsFor(3, false, 1).kind).toBe('twoDigit');
    expect(paramsFor(5, false, 1).kind).toBe('threeDigit');
    expect(paramsFor(7, false, 1).kind).toBe('decimal');
    expect(paramsFor(10, false, 1).kind).toBe('fraction');
    expect(paramsFor(4, false, 1).switching).toBe(false);
    expect(paramsFor(5, false, 1).switching).toBe(true);
    expect(paramsFor(10, false, 1).limitMs).toBe(2000);
    expect(paramsFor(10, false, 1.5).limitMs).toBe(3000);
    expect(paramsFor(10, true, 1).trials).toBe(12);
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])('level %i: valid, never-equal pairs, reproducible', (level) => {
    const p = { ...paramsFor(level, false, 1), trials: 200 };
    const trials = makeTrials(p, level * 13);
    expect(makeTrials(p, level * 13)).toEqual(trials);
    for (const t of trials) {
      const [a, b] = t.pair;
      expect(compare(a, b)).not.toBe(0);
      // the written text matches the value
      for (const v of t.pair) {
        if (p.kind === 'fraction') expect(v.text).toBe(`${v.num}/${v.den}`);
        else expect(Number(v.text)).toBeCloseTo(value(v), 10);
      }
      const ans = t.pair[answerFor(t)];
      const other = t.pair[1 - answerFor(t)];
      if (t.ask === 'larger') expect(value(ans)).toBeGreaterThan(value(other));
      else expect(value(ans)).toBeLessThan(value(other));
      if (p.kind === 'threeDigit') {
        expect(Math.abs(a.num - b.num) / Math.max(a.num, b.num)).toBeLessThan(0.1);
        expect(a.text).toHaveLength(3);
      }
    }
    if (p.switching) expect(new Set(trials.map((t) => t.ask)).size).toBe(2);
  });

  it('decimals contrast tenths with hundredths (e.g. 0.5 vs 0.45)', () => {
    for (const t of makeTrials({ ...paramsFor(7, false, 1), trials: 50 }, 2)) {
      const lens = t.pair.map((v) => v.text.split('.')[1].length).sort();
      expect(lens).toEqual([1, 2]);
    }
  });
});
