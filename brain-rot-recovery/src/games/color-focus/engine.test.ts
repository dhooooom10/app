import { answerFor, makeTrials, paramsFor } from './engine';

describe('color-focus engine', () => {
  it('scales difficulty with level', () => {
    const easy = paramsFor(1, false, 1);
    const hard = paramsFor(10, false, 1);
    expect(easy.colors).toHaveLength(3);
    expect(hard.colors).toHaveLength(5);
    expect(easy.limitMs).toBeNull();
    expect(hard.limitMs).toBeLessThan(paramsFor(3, false, 1).limitMs!);
    expect(hard.incongruent).toBeGreaterThan(easy.incongruent);
    expect(hard.switchRate).toBeGreaterThan(0);
    expect(paramsFor(5, false, 1.5).limitMs).toBe(Math.round(paramsFor(5, false, 1).limitMs! * 1.5));
  });

  it('generates reproducible, valid trials', () => {
    const p = paramsFor(6, false, 1);
    const a = makeTrials(p, 99);
    expect(makeTrials(p, 99)).toEqual(a);
    expect(a).toHaveLength(20);
    for (const t of a) {
      expect(t.options).toContain(t.ink);
      expect(t.options).toContain(t.word);
      expect(new Set(t.options).size).toBe(p.colors.length);
    }
    const incongruent = a.filter((t) => t.word !== t.ink).length;
    expect(incongruent).toBeGreaterThan(5);
  });

  it('answer follows the cue', () => {
    expect(answerFor({ word: 'red', ink: 'blue', ask: 'ink', options: [] })).toBe('blue');
    expect(answerFor({ word: 'red', ink: 'blue', ask: 'word', options: [] })).toBe('red');
  });

  it('short (assessment) variant uses fewer trials', () => {
    expect(makeTrials(paramsFor(3, true, 1), 1)).toHaveLength(12);
  });
});
