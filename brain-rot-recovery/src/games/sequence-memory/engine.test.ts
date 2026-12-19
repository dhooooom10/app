import { makeSequence, nextLength, PADS, paramsFor, playbackDuration } from './engine';

describe('sequence-memory engine', () => {
  it('scales pads, start length and speed with level', () => {
    expect(paramsFor(1, false, 1)).toMatchObject({ pads: 4, cols: 2, startLength: 3, onMs: 600 });
    expect(paramsFor(5, false, 1)).toMatchObject({ pads: 6, cols: 3, startLength: 5 });
    expect(paramsFor(10, false, 1)).toMatchObject({ pads: 9, cols: 3, startLength: 7, onMs: 450 });
    expect(paramsFor(3, false, 2).offMs).toBe(500);
    expect(paramsFor(3, true, 1).rounds).toBe(4);
    expect(paramsFor(3, false, 1).rounds).toBe(6);
  });

  it('gives every pad a distinct colour and shape', () => {
    expect(new Set(PADS.map((p) => p.shape)).size).toBe(PADS.length);
    expect(new Set(PADS.map((p) => p.color)).size).toBe(PADS.length);
  });

  it('builds reproducible sequences on valid pads without immediate repeats', () => {
    const p = paramsFor(8, false, 1);
    for (let seed = 1; seed < 30; seed++) {
      const seq = makeSequence(p, seed, 3, 10);
      expect(makeSequence(p, seed, 3, 10)).toEqual(seq);
      expect(seq).toHaveLength(10);
      seq.forEach((pad, i) => {
        expect(pad).toBeGreaterThanOrEqual(0);
        expect(pad).toBeLessThan(p.pads);
        if (i) expect(pad).not.toBe(seq[i - 1]);
      });
    }
  });

  it('grows after a perfect round only', () => {
    const p = paramsFor(1, false, 1);
    expect(nextLength(p, 4, true)).toBe(5);
    expect(nextLength(p, 4, false)).toBe(4);
    expect(nextLength(p, 14, true)).toBe(14);
    expect(playbackDuration(p, 3)).toBe(700 + 3 * 850);
  });
});
