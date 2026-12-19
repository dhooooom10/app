import { makeTrials, paramsFor, sameItem } from './engine';

describe('odd-one engine', () => {
  it('scales difficulty with level', () => {
    expect(paramsFor(1, false, 1)).toMatchObject({ grid: 3, variant: 'shape' });
    expect(paramsFor(3, false, 1)).toMatchObject({ grid: 4, variant: 'color' });
    expect(paramsFor(5, false, 1)).toMatchObject({ grid: 4, variant: 'ring', ringDelta: 180 });
    expect(paramsFor(8, false, 1)).toMatchObject({ grid: 5, variant: 'ring', ringDelta: 90 });
    expect(paramsFor(10, false, 1)).toMatchObject({ grid: 6, variant: 'ring', ringDelta: 45 });
    expect(paramsFor(10, false, 1).limitMs).toBeLessThan(paramsFor(1, false, 1).limitMs);
    expect(paramsFor(4, false, 1.5).limitMs).toBe(Math.round(paramsFor(4, false, 1).limitMs * 1.5));
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])('level %i: exactly one item differs, reproducibly', (level) => {
    const p = paramsFor(level, false, 1);
    const trials = makeTrials(p, 42 + level);
    expect(makeTrials(p, 42 + level)).toEqual(trials);
    expect(trials).toHaveLength(12);
    for (const t of trials) {
      expect(t.items).toHaveLength(p.grid * p.grid);
      const odd = t.items[t.odd];
      const others = t.items.filter((_, i) => i !== t.odd);
      expect(others.every((o) => sameItem(o, others[0]))).toBe(true);
      expect(sameItem(odd, others[0])).toBe(false);
    }
  });

  it('ring gaps differ by the configured angle', () => {
    const p = paramsFor(9, false, 1);
    for (const t of makeTrials(p, 7)) {
      const other = t.items[(t.odd + 1) % t.items.length];
      const d = Math.abs(t.items[t.odd].rotation - other.rotation) % 360;
      expect([45, 315]).toContain(d);
    }
  });

  it('short (assessment) variant uses fewer trials', () => {
    expect(makeTrials(paramsFor(3, true, 1), 1)).toHaveLength(8);
  });
});
