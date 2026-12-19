import { CATEGORY_COUNT, makeRounds, paramsFor, scoreRound, studyDuration, WORDS_PER_CATEGORY } from './engine';
import { strings } from './strings';

const key = (w: { cat: number; idx: number }) => `${w.cat}:${w.idx}`;

describe('word-recall engine', () => {
  it('has a complete word bank with the same shape in both languages', () => {
    for (const lang of ['en', 'ar'] as const) {
      const bank = strings[lang].words;
      expect(bank).toHaveLength(CATEGORY_COUNT);
      for (const cat of bank) expect(cat).toHaveLength(WORDS_PER_CATEGORY);
      const all = bank.flat();
      expect(new Set(all).size).toBe(all.length);
      if (lang === 'ar') for (const w of all) expect(w).not.toMatch(/[\u064B-\u0652]/); // no diacritics
    }
  });

  it('scales the list length with level', () => {
    expect(paramsFor(1, false, 1)).toMatchObject({ words: 4, rounds: 2, wordMs: 1500, similarLures: false });
    expect(paramsFor(5, false, 1)).toMatchObject({ words: 8, similarLures: true });
    expect(paramsFor(10, false, 1).words).toBe(12);
    expect(paramsFor(3, true, 1).rounds).toBe(1);
    expect(paramsFor(3, false, 2).wordMs).toBe(3000);
    expect(studyDuration(paramsFor(1, false, 1))).toBe(4 * 1800);
  });

  it('builds reproducible rounds with no word reused in a game', () => {
    for (let level = 1; level <= 10; level++) {
      const p = paramsFor(level, false, 1);
      const rounds = makeRounds(p, 99 + level);
      expect(makeRounds(p, 99 + level)).toEqual(rounds);
      const used = rounds.flatMap((r) => r.grid.map((c) => key(c.word)));
      expect(new Set(used).size).toBe(used.length);
      for (const r of rounds) {
        expect(r.studied).toHaveLength(p.words);
        expect(r.grid).toHaveLength(p.words * 2);
        expect(r.grid.filter((c) => c.seen).map((c) => key(c.word)).sort()).toEqual(r.studied.map(key).sort());
      }
    }
  });

  it('draws lures from the studied categories from level 5, from other categories below', () => {
    const hard = makeRounds(paramsFor(6, false, 1), 4);
    for (const r of hard) {
      const cats = new Set(r.studied.map((w) => w.cat));
      for (const c of r.grid.filter((c) => !c.seen)) expect(cats.has(c.word.cat)).toBe(true);
    }
    const easy = makeRounds(paramsFor(2, false, 1), 4);
    for (const r of easy) {
      const cats = new Set(r.studied.map((w) => w.cat));
      for (const c of r.grid.filter((c) => !c.seen)) expect(cats.has(c.word.cat)).toBe(false);
    }
  });

  it('scores hits minus false alarms', () => {
    const [r] = makeRounds(paramsFor(1, false, 1), 1);
    const seen = r.grid.map((c, i) => (c.seen ? i : -1)).filter((i) => i >= 0);
    const unseen = r.grid.map((c, i) => (!c.seen ? i : -1)).filter((i) => i >= 0);
    expect(scoreRound(r, new Set(seen))).toEqual({ hits: 4, falseAlarms: 0, credit: 1 });
    expect(scoreRound(r, new Set([seen[0], unseen[0], unseen[1]])).credit).toBe(0);
  });
});
