import { creditFor, directionPlan, expectedAnswer, makeDigits, nextSpan, paramsFor, showDuration } from './engine';

describe('number-memory engine', () => {
  it('scales the starting span with level', () => {
    expect(paramsFor(1, false, 1).startSpan).toBe(3);
    expect(paramsFor(5, false, 1).startSpan).toBe(5);
    expect(paramsFor(10, false, 1).startSpan).toBe(9);
    expect(paramsFor(1, false, 1).backwards).toBe(false);
    expect(paramsFor(6, false, 1).backwards).toBe(true);
    expect(paramsFor(3, false, 1.5).onMs).toBe(1200);
  });

  it('short (assessment) variant has 6 trials and stays around a minute', () => {
    const p = paramsFor(3, true, 1);
    expect(p.trials).toBe(6);
    // span 4 → ~4.7s to watch per trial; 6 trials of watch + typing fit in 60-90s
    expect(showDuration(p, p.startSpan) * p.trials).toBeLessThan(40000);
  });

  it('plans half the trials backwards from level 6, never the first', () => {
    const p = paramsFor(7, false, 1);
    const plan = directionPlan(p, 9);
    expect(plan).toEqual(directionPlan(p, 9));
    expect(plan[0]).toBe(false);
    expect(plan.filter(Boolean)).toHaveLength(4);
    expect(directionPlan(paramsFor(3, false, 1), 9).some(Boolean)).toBe(false);
  });

  it('generates reproducible digits without repeats or easy runs', () => {
    for (let seed = 1; seed < 40; seed++) {
      const d = makeDigits(seed, 2, 9);
      expect(makeDigits(seed, 2, 9)).toEqual(d);
      expect(d).toHaveLength(9);
      for (let i = 1; i < d.length; i++) {
        expect(d[i]).not.toBe(d[i - 1]);
        if (i >= 2) expect(Math.abs(d[i] - d[i - 1]) === 1 && d[i] - d[i - 1] === d[i - 1] - d[i - 2]).toBe(false);
      }
    }
  });

  it('gives positional partial credit and adapts the span', () => {
    expect(expectedAnswer([1, 2, 3], true)).toEqual([3, 2, 1]);
    expect(creditFor([4, 7, 2, 9], '4729')).toBe(1);
    expect(creditFor([4, 7, 2, 9], '4792')).toBe(0.5);
    expect(creditFor([4, 7, 2, 9], '47291')).toBe(0.8);
    expect(creditFor([4, 7, 2, 9], '')).toBe(0);
    const p = paramsFor(1, false, 1);
    expect(nextSpan(p, 4, true)).toBe(5);
    expect(nextSpan(p, 4, false)).toBe(3);
    expect(nextSpan(p, 2, false)).toBe(2);
    expect(nextSpan(p, 12, true)).toBe(12);
  });
});
