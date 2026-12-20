import { CATALOG, RELAXED_TIME_FACTOR, timeScaleFor } from '../catalog';
import { evaluate } from '../scoring';

describe('relaxed mode', () => {
  it('keeps the age scale when off and widens it when on', () => {
    expect(timeScaleFor(null, false)).toBe(1);
    expect(timeScaleFor('senior', false)).toBe(1.6);
    expect(timeScaleFor('adult', true)).toBe(RELAXED_TIME_FACTOR);
    expect(timeScaleFor('senior', true)).toBeCloseTo(1.6 * RELAXED_TIME_FACTOR);
  });

  it('never lowers a score: the same answers score at least as well with more time', () => {
    const meta = CATALOG.reaction;
    const outcome = { correct: 9, total: 10, durationMs: 30_000, avgRtMs: 520 };
    const normal = evaluate(meta, outcome, 4, timeScaleFor('adult', false));
    const relaxed = evaluate(meta, outcome, 4, timeScaleFor('adult', true));
    expect(relaxed.accuracy).toBe(normal.accuracy);
    expect(relaxed.performance).toBeGreaterThanOrEqual(normal.performance);
  });
});
