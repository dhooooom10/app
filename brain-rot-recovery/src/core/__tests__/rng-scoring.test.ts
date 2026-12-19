import { CATALOG } from '../catalog';
import { createRng, hashSeed } from '../rng';
import { evaluate, outcomeAccuracy, pointsFor, resultIndex, xpFor } from '../scoring';

describe('rng', () => {
  it('is deterministic for a seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    expect(Array.from({ length: 5 }, () => a.next())).toEqual(Array.from({ length: 5 }, () => b.next()));
  });
  it('int() stays in range and covers it', () => {
    const r = createRng(1);
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const v = r.int(2, 5);
      expect(v).toBeGreaterThanOrEqual(2);
      expect(v).toBeLessThanOrEqual(5);
      seen.add(v);
    }
    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
  });
  it('shuffle keeps all items and sample is distinct', () => {
    const r = createRng(7);
    const items = [1, 2, 3, 4, 5, 6];
    expect(r.shuffle(items).sort()).toEqual(items);
    const s = r.sample(items, 4);
    expect(new Set(s).size).toBe(4);
  });
  it('hashSeed is stable', () => {
    expect(hashSeed('plan:2026-12-19')).toBe(hashSeed('plan:2026-12-19'));
    expect(hashSeed('a')).not.toBe(hashSeed('b'));
  });
});

describe('scoring', () => {
  const reaction = CATALOG.reaction;
  const deep = CATALOG['sustained-attention'];

  it('accuracy falls back to correct/total and is clamped', () => {
    expect(outcomeAccuracy({ correct: 3, total: 4, durationMs: 1 })).toBe(0.75);
    expect(outcomeAccuracy({ correct: 0, total: 0, durationMs: 1 })).toBe(0);
    expect(outcomeAccuracy({ correct: 1, total: 1, accuracy: 1.4, durationMs: 1 })).toBe(1);
  });

  it('speed never rescues wrong answers', () => {
    const fastWrong = evaluate(reaction, { correct: 2, total: 10, durationMs: 1, reactionTimesMs: [200, 210] }, 3);
    const slowRight = evaluate(reaction, { correct: 10, total: 10, durationMs: 1, reactionTimesMs: Array(10).fill(640) }, 3);
    expect(fastWrong.performance).toBeLessThan(0.25);
    expect(slowRight.performance).toBeGreaterThan(0.6);
  });

  it('speed weight is ignored for deep-focus games', () => {
    const e = evaluate(deep, { correct: 9, total: 10, durationMs: 1, reactionTimesMs: [5000] }, 3);
    expect(e.performance).toBeCloseTo(0.9);
    expect(e.speedScore).toBeNull();
  });

  it('age time scale relaxes speed expectations', () => {
    const o = { correct: 10, total: 10, durationMs: 1, reactionTimesMs: Array(10).fill(600) };
    expect(evaluate(reaction, o, 3, 1.6).performance).toBeGreaterThan(evaluate(reaction, o, 3, 1).performance);
  });

  it('points grow with level and index maps to 0..1000', () => {
    expect(pointsFor(1, 1)).toBe(100);
    expect(pointsFor(1, 10)).toBe(280);
    expect(resultIndex(1, 0)).toBe(0);
    expect(resultIndex(10, 1)).toBe(1000);
    expect(resultIndex(3, 0.5)).toBe(250);
  });

  it('xp halves after twice the daily goal', () => {
    expect(xpFor(1, 0, 15)).toBe(30);
    expect(xpFor(1, 31, 15)).toBe(15);
  });
});
