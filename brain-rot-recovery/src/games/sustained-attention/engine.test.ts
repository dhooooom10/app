import { classify, displayChar, isGo, makeStream, modeFor, paramsFor, score } from './engine';
import { strings } from './strings';

describe('sustained-attention engine', () => {
  it('scales duration, pace and rule with level', () => {
    const l1 = paramsFor(1, false, 1);
    const l10 = paramsFor(10, false, 1);
    expect(l1.durationMs).toBe(60_000);
    expect(l10.durationMs).toBe(150_000);
    expect(l1.soaMs).toBe(900);
    expect(l10.soaMs).toBe(700);
    expect(l10.visibleMs).toBeLessThan(l10.soaMs);
    expect([1, 3, 4, 6, 7, 10].map(modeFor)).toEqual(['x', 'x', 'ax', 'ax', 'sart', 'sart']);
    expect(l1.stimuli).toBe(Math.floor(60_000 / 900));
  });

  it('short (assessment) variant lasts ~50 s at any level, and timeScale slows the pace only', () => {
    for (const L of [1, 5, 10]) expect(paramsFor(L, true, 1).durationMs).toBe(50_000);
    const slow = paramsFor(2, true, 1.5);
    expect(slow.durationMs).toBe(50_000);
    expect(slow.soaMs).toBe(Math.round(paramsFor(2, true, 1).soaMs * 1.5));
    expect(slow.stimuli).toBeLessThan(paramsFor(2, true, 1).stimuli);
  });

  it('is deterministic per seed', () => {
    const p = paramsFor(5, false, 1);
    expect(makeStream(p, 42)).toEqual(makeStream(p, 42));
    expect(makeStream(p, 42)).not.toEqual(makeStream(p, 43));
  });

  it('X mode: about 20% targets', () => {
    const p = paramsFor(2, false, 1);
    let go = 0;
    let n = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const st = makeStream(p, seed);
      expect(st).toHaveLength(p.stimuli);
      go += st.filter((x) => x.go).length;
      n += st.length;
      for (const x of st) expect(x.go).toBe(x.char === 'X');
    }
    expect(go / n).toBeGreaterThan(0.15);
    expect(go / n).toBeLessThan(0.25);
  });

  it('AX mode: targets only after A, with A-not-X and X-without-A lures', () => {
    const p = paramsFor(5, false, 1);
    let lureAY = 0;
    let lureBX = 0;
    let targets = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const st = makeStream(p, seed);
      st.forEach((x, i) => {
        const prev = st[i - 1]?.char;
        expect(x.go).toBe(x.char === 'X' && prev === 'A');
        if (x.go) targets++;
        if (prev === 'A' && x.char !== 'X') lureAY++;
        if (x.char === 'X' && prev !== 'A') lureBX++;
      });
    }
    expect(targets).toBeGreaterThan(50);
    expect(lureAY).toBeGreaterThan(10);
    expect(lureBX).toBeGreaterThan(10);
  });

  it('SART mode: tap every digit except 3 (≈11% no-go)', () => {
    const p = paramsFor(8, false, 1);
    const st = makeStream(p, 7);
    const noGo = st.filter((x) => !x.go);
    expect(noGo.every((x) => x.char === '3')).toBe(true);
    expect(noGo.length / st.length).toBeGreaterThan(0.05);
    expect(noGo.length / st.length).toBeLessThan(0.2);
    expect(st.every((x) => /^[1-9]$/.test(x.char))).toBe(true);
  });

  it('classifies responses and balances hit and correct-rejection rates', () => {
    expect(isGo('ax', 'X', 'B')).toBe(false);
    expect(classify({ char: 'X', go: true }, true)).toBe('hit');
    expect(classify({ char: 'X', go: true }, false)).toBe('miss');
    expect(classify({ char: 'K', go: false }, true)).toBe('falseAlarm');
    expect(classify({ char: 'K', go: false }, false)).toBe('correctRejection');

    const st = makeStream(paramsFor(1, true, 1), 3);
    const perfect = score(st, st.map((x) => x.go));
    expect(perfect.accuracy).toBe(1);
    expect(perfect.correct).toBe(st.length);
    // Tapping everything or nothing is worth exactly 50%.
    expect(score(st, st.map(() => true)).accuracy).toBe(0.5);
    expect(score(st, []).accuracy).toBe(0.5);
    const sc = score(st, st.map((x) => !x.go));
    expect(sc.accuracy).toBe(0);
    expect(sc.hits + sc.misses + sc.falseAlarms + sc.correctRejections).toBe(st.length);
  });
});

describe('sustained-attention letters in Arabic', () => {
  const latin = [...'ABCDEFGHJKLMNPRSTUVXZ'];

  it('shows the cue as «ع», the target as «س», and every other letter as an Arabic letter', () => {
    expect(displayChar('A', 'ar')).toBe('ع');
    expect(displayChar('X', 'ar')).toBe('س');
    for (const ch of latin) expect(displayChar(ch, 'ar')).toMatch(/^[\u0621-\u064A]$/);
  });

  it('never shows a filler that looks like the cue or the target, or that differs from them only by dots', () => {
    const fillers = latin.filter((ch) => ch !== 'A' && ch !== 'X').map((ch) => displayChar(ch, 'ar'));
    for (const f of fillers) expect(['ع', 'س', 'غ', 'ش']).not.toContain(f);
  });

  it('keeps English, and digits in both languages, unchanged', () => {
    for (const ch of latin) expect(displayChar(ch, 'en')).toBe(ch);
    expect(displayChar('3', 'ar')).toBe('3');
  });

  it('a whole Arabic stream has no Latin letter, and the Arabic rules name the Arabic letters', () => {
    for (const mode of ['x', 'ax'] as const) {
      const stream = makeStream({ ...paramsFor(5, false, 1), mode }, 7);
      expect(stream.map((s) => displayChar(s.char, 'ar')).join('')).not.toMatch(/[A-Z]/);
    }
    expect(strings.ar.ruleX).toContain('«س»');
    expect(strings.ar.ruleAX).toContain('«ع»');
    expect(`${strings.ar.ruleX}${strings.ar.ruleAX}`).not.toMatch(/[A-Z]/);
  });
});

