import { sameItem } from '../kit/items';
import { accuracyFor, makeStream, paramsFor } from './engine';

describe('focus-timer engine', () => {
  it('lengthens the session with level; short variant is 45 s', () => {
    expect(paramsFor(1, false, 1).durationMs).toBe(60000);
    expect(paramsFor(10, false, 1).durationMs).toBe(150000);
    expect(paramsFor(10, true, 1).durationMs).toBe(45000);
    expect(paramsFor(3, false, 1)).toMatchObject({ minGapMs: 1600, maxGapMs: 2400 });
    expect(paramsFor(8, false, 1).maxGapMs).toBeLessThan(2400);
    expect(paramsFor(3, false, 1.5).minGapMs).toBe(2400);
    expect(paramsFor(10, false, 1).nearRate).toBeGreaterThan(paramsFor(1, false, 1).nearRate);
  });

  it('builds a reproducible, honest stream that fits the session', () => {
    for (let level = 1; level <= 10; level++) {
      const p = paramsFor(level, false, 1);
      const st = makeStream(p, 300 + level);
      expect(makeStream(p, 300 + level)).toEqual(st);
      expect(st.actual).toBe(st.items.filter((i) => i.isTarget).length);
      expect(st.actual).toBeGreaterThanOrEqual(3);
      for (const [i, it] of st.items.entries()) {
        expect(sameItem(it.item, st.target)).toBe(it.isTarget);
        expect(it.at + it.visibleMs).toBeLessThanOrEqual(p.durationMs);
        if (i) expect(it.at).toBeGreaterThan(st.items[i - 1].at + st.items[i - 1].visibleMs); // blank between shapes
      }
      const rate = st.actual / st.items.length;
      expect(rate).toBeGreaterThan(0.08);
      expect(rate).toBeLessThan(0.5);
    }
  });

  it('uses more look-alike distractors at high levels', () => {
    const near = (level: number) => {
      let n = 0;
      let total = 0;
      for (let seed = 0; seed < 10; seed++) {
        const st = makeStream(paramsFor(level, false, 1), seed);
        for (const it of st.items.filter((i) => !i.isTarget)) {
          total++;
          if (it.item.shape === st.target.shape || it.item.color === st.target.color) n++;
        }
      }
      return n / total;
    };
    expect(near(10)).toBeGreaterThan(near(1) + 0.3);
  });

  it('scores counting error', () => {
    expect(accuracyFor(12, 12)).toBe(1);
    expect(accuracyFor(11, 12)).toBeCloseTo(11 / 12);
    expect(accuracyFor(30, 12)).toBe(0);
  });
});
