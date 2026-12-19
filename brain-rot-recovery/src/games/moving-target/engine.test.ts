import { makeRounds, minGap, movementMs, paramsFor } from './engine';

describe('moving-target engine', () => {
  it('scales balls, targets and speed with level', () => {
    const easy = paramsFor(1, false, 1);
    const hard = paramsFor(10, false, 1);
    expect(easy).toMatchObject({ balls: 5, targets: 1, segMs: 1400 });
    expect(hard).toMatchObject({ balls: 10, targets: 4, segMs: 700 });
    expect(movementMs(easy)).toBeGreaterThanOrEqual(5000);
    expect(movementMs(hard)).toBeLessThanOrEqual(8000);
    expect(paramsFor(5, false, 1, true).segMs).toBe(Math.round(paramsFor(5, false, 1).segMs * 1.6));
    expect(paramsFor(5, false, 1.5).highlightMs).toBe(3000);
    expect(paramsFor(5, true, 1).rounds).toBe(3);
  });

  it.each([1, 4, 7, 10])('level %i: reproducible paths with non-overlapping stops', (level) => {
    const p = paramsFor(level, false, 1);
    const rounds = makeRounds(p, 77 + level);
    expect(makeRounds(p, 77 + level)).toEqual(rounds);
    for (const r of rounds) {
      expect(new Set(r.targets).size).toBe(p.targets);
      expect(r.path).toHaveLength(p.segments + 1);
      for (const pts of r.path) {
        expect(pts).toHaveLength(p.balls);
        for (const pt of pts) {
          expect(pt.x).toBeGreaterThan(0);
          expect(pt.x).toBeLessThan(1);
          expect(pt.y).toBeGreaterThan(0);
          expect(pt.y).toBeLessThan(1);
        }
        // On a 360 × 560 arena with 60 dp balls, stops never overlap.
        expect(minGap(pts, 360 - 60, 560 - 60)).toBeGreaterThan(60);
      }
    }
  });
});
