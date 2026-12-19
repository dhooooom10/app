import { createRng } from '@/core/rng';

import { makeProblem, makeProblems, paramsFor, type Problem } from './engine';

/** Evaluates a displayed expression, to prove every stored answer matches what the player sees. */
function evaluate(text: string): number {
  const js = text.replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/(\d+)²/g, '($1*$1)');
  if (!/^[\d\s+\-*/()]+$/.test(js)) throw new Error(`Unexpected expression: ${text}`);
  return Function(`"use strict"; return (${js});`)() as number;
}

const valueOf = (p: Problem) => (p.kind === 'expr' ? evaluate(p.text) : (p.of * p.pct) / 100);

describe('mental-math engine', () => {
  it('has 10 problems (8 in the short variant)', () => {
    expect(paramsFor(3, false, 1).trials).toBe(10);
    expect(paramsFor(3, true, 1).trials).toBe(8);
    expect(paramsFor(3, false, 2).revealMs).toBe(3000);
  });

  it('only produces whole, non-negative answers that match the shown problem', () => {
    for (let level = 1; level <= 10; level++) {
      const rng = createRng(level * 7);
      for (let i = 0; i < 300; i++) {
        const p = makeProblem(level, rng);
        expect(Number.isInteger(p.answer)).toBe(true);
        expect(p.answer).toBeGreaterThanOrEqual(0);
        expect(valueOf(p)).toBe(p.answer);
      }
    }
  });

  it('follows the level curriculum', () => {
    const sample = (level: number) => Array.from({ length: 200 }, (_, i) => makeProblem(level, createRng(i)));
    const texts = (level: number) => sample(level).map((p) => (p.kind === 'expr' ? p.text : '%'));
    expect(texts(1).every((t) => /^\d \+ \d$/.test(t))).toBe(true);
    expect(sample(2).every((p) => p.answer <= 20)).toBe(true);
    expect(texts(5).every((t) => t.includes('×'))).toBe(true);
    expect(texts(6).some((t) => t.includes('÷'))).toBe(true);
    expect(texts(7).every((t) => t.split(/[+−×]/).length === 3)).toBe(true);
    expect(sample(9).every((p) => p.kind === 'percent')).toBe(true);
    expect(texts(10).some((t) => t.includes('²'))).toBe(true);
    expect(sample(1).every((p) => p.answer <= 18)).toBe(true);
    expect(Math.max(...sample(8).map((p) => p.answer))).toBeGreaterThan(200);
  });

  it('is reproducible per seed', () => {
    const p = paramsFor(7, false, 1);
    expect(makeProblems(p, 5)).toEqual(makeProblems(p, 5));
    expect(makeProblems(p, 5)).not.toEqual(makeProblems(p, 6));
  });
});
