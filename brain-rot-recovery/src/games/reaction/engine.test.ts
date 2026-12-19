import { makeTrials, paramsFor } from './engine';

describe('reaction engine', () => {
  it('moves from simple to go/no-go to choice reaction', () => {
    expect(paramsFor(1, false, 1)).toMatchObject({ mode: 'simple', trials: 12, noGoShare: 0 });
    expect(paramsFor(2, true, 1)).toMatchObject({ mode: 'simple', trials: 10 });
    expect(paramsFor(4, false, 1).noGoShare).toBeCloseTo(0.25);
    expect(paramsFor(7, false, 1).noGoShare).toBeCloseTo(0.35);
    expect(paramsFor(9, false, 1)).toMatchObject({ mode: 'choice', noGoShare: 0.2 });
    expect(paramsFor(5, false, 1.5)).toMatchObject({ goWindowMs: 3000, noGoWindowMs: 2250 });
  });

  it.each([1, 5, 9])('level %i: reproducible trials with a fixed no-go count', (level) => {
    const p = paramsFor(level, false, 1);
    const trials = makeTrials(p, 13);
    expect(makeTrials(p, 13)).toEqual(trials);
    expect(trials).toHaveLength(p.trials);
    expect(trials[0].go).toBe(true);
    expect(trials.filter((t) => !t.go)).toHaveLength(Math.round(p.noGoShare * p.trials));
    for (const t of trials) {
      expect(t.waitMs).toBeGreaterThanOrEqual(1200);
      expect(t.waitMs).toBeLessThanOrEqual(3500);
      if (p.mode === 'choice' && t.go) expect(['left', 'right']).toContain(t.side);
      else expect(t.side).toBeNull();
    }
  });

  it('varies the waiting time so the signal cannot be anticipated', () => {
    const waits = makeTrials(paramsFor(1, false, 1), 4).map((t) => t.waitMs);
    expect(new Set(waits).size).toBeGreaterThan(8);
  });
});
