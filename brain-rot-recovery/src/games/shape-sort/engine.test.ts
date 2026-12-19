import { answerFor, categoryOf, CATEGORIES, makeSession, paramsFor } from './engine';

describe('shape-sort engine', () => {
  it('adds dimensions and switches rules more often as level rises', () => {
    expect(paramsFor(1, false, 1)).toMatchObject({ dims: 1, switchEvery: null, trials: 24 });
    expect(paramsFor(3, false, 1)).toMatchObject({ dims: 2, switchEvery: 8 });
    expect(paramsFor(7, false, 1)).toMatchObject({ dims: 3 });
    expect(paramsFor(10, false, 1).switchEvery).toBe(3);
    expect(paramsFor(10, true, 1).trials).toBe(14);
    expect(paramsFor(5, false, 2).limitMs).toBe(5500);
  });

  it.each([1, 3, 6, 8, 10])('level %i: reproducible session, valid rules and bins', (level) => {
    const p = paramsFor(level, false, 1);
    const session = makeSession(p, 101 + level);
    expect(makeSession(p, 101 + level)).toEqual(session);
    const rules = new Set(session.trials.map((t) => t.rule));
    expect(rules.size).toBe(p.dims);
    for (const [dim, bins] of Object.entries(session.bins)) {
      expect([bins.left, bins.right].sort()).toEqual([...CATEGORIES[dim as keyof typeof CATEGORIES]].sort());
    }
    session.trials.forEach((t, i) => {
      const side = answerFor(session, t);
      expect(session.bins[t.rule][side]).toBe(categoryOf(t.stim, t.rule));
      if (i > 0) expect(t.switched).toBe(t.rule !== session.trials[i - 1].rule);
    });
    if (p.switchEvery) expect(session.trials.filter((t) => t.switched).length).toBe(Math.floor((p.trials - 1) / p.switchEvery));
  });

  it('classifies stimuli', () => {
    expect(categoryOf({ color: 'blue', kind: 'circle', outline: true }, 'shape')).toBe('round');
    expect(categoryOf({ color: 'blue', kind: 'star', outline: true }, 'shape')).toBe('angular');
    expect(categoryOf({ color: 'orange', kind: 'star', outline: true }, 'fill')).toBe('outline');
    expect(categoryOf({ color: 'orange', kind: 'star', outline: false }, 'color')).toBe('orange');
  });
});
