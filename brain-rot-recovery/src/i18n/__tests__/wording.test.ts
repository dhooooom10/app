/** One gentle name for the starting check-in in Arabic, as English says "check-in" everywhere. */
describe('Arabic wording', () => {
  const ar = JSON.stringify(require('../ar').ar);

  it('calls the starting check-in «جولة البداية», never a test or an assessment', () => {
    expect(ar).not.toMatch(/(اختبار|تقييم)\s*(ال)?بداية/);
    expect(ar).not.toMatch(/ابدأ الاختبار/);
    expect(ar.match(/جولة البداية/g)?.length).toBeGreaterThanOrEqual(6);
  });
});

/** The warm-up has one name on Today, in Wellness and on its own screen, in both languages. */
describe('warm-up name', () => {
  const { en } = require('../en');
  const { ar } = require('../ar');

  it('uses the screen title on both entry points', () => {
    for (const lang of [en, ar]) {
      expect(lang.home.wellnessTitle).toBe(lang.warmup.title);
      expect(lang.wellness.warmupTitle).toBe(lang.warmup.title);
    }
    expect(JSON.stringify(ar)).not.toMatch(/إحماء/);
  });
});

/** "Level" is each game's difficulty; the XP standing is a rank, so the two never share a word. */
describe('rank and level', () => {
  const { en } = require('../en');
  const { ar } = require('../ar');

  it('names the XP standing differently from the game level', () => {
    expect(en.home.statLevel).toBe('Rank');
    expect(en.profile.level).toBe('Rank {n}');
    expect(en.profile.xpToNext).not.toMatch(/level/i);
    expect(ar.home.statLevel).toBe('الرتبة');
    expect(ar.profile.level).not.toMatch(/المستوى/);
    expect(ar.profile.xpToNext).not.toMatch(/المستوى/);
  });
});

/** One way of writing the accusative ending across the app and every game: «مجدداً، أبداً، واحداً». */
describe('Arabic spelling', () => {
  const fs = require('fs') as typeof import('fs');
  const path = require('path') as typeof import('path');
  const root = path.join(__dirname, '..', '..');
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name)) files.push(p);
    }
  };
  walk(root);

  it('puts the tanween after the alif, never before it', () => {
    const off = files.filter((f) => fs.readFileSync(f, 'utf8').includes('\u064b\u0627')).map((f) => path.relative(root, f));
    expect(off).toEqual([]);
  });

  it('writes «واحداً تلو الآخر» with its tanween', () => {
    const off = files.filter((f) => /واحدا تلو/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(root, f));
    expect(off).toEqual([]);
  });
});

/** English is written in UK spelling ("Colour Focus", "practising"), so US forms do not creep in beside it. */
describe('English spelling', () => {
  it('uses UK forms in the app and game strings', () => {
    const fs = require('fs');
    const path = require('path');
    const games = path.join(__dirname, '../../games');
    const files = fs
      .readdirSync(games)
      .map((d: string) => path.join(games, d, 'strings.ts'))
      .filter((f: string) => fs.existsSync(f));
    const leaves = (v: unknown): string[] => (typeof v === 'string' ? [`'${v}'`] : v && typeof v === 'object' ? Object.values(v).flatMap(leaves) : []);
    const values = [...leaves(require('../en').en), ...files.map((f: string) => fs.readFileSync(f, 'utf8'))]
      .join('\n')
      // Only quoted text, without {placeholders}.
      .match(/'[^'\n]*'|"[^"\n]*"/g)!
      .map((v: string) => v.replace(/\{\w+\}/g, ''));
    const us = /\b(memoriz|organiz|recogniz|realiz|prioritiz|customiz|minimiz|apologiz)\w*|\b(color|favor|behavior|center|practicing)\b/i;
    expect(values.filter((v: string) => us.test(v))).toEqual([]);
  });
});

describe('labels match where they lead', () => {
  const { en } = require('../en');
  const { ar } = require('../ar');

  it('the Today button that opens Daily training says training, not plan', () => {
    expect(en.home.viewPlan).toBe('View training');
    expect(ar.home.viewPlan).toBe('عرض التدريب');
    expect(en.training.title).toBe('Daily training');
    expect(ar.training.title).toBe('التدريب اليومي');
  });

  it('a profile without a name is called the profile, not a place', () => {
    expect(en.profile.guest).toBe('Your profile');
    expect(ar.profile.guest).toBe('ملفك الشخصي');
  });
});


/** Round 13 (P2): at large text "check-" was left alone at a line end; the English word keeps its hyphen unbroken. */
describe('check-in hyphen', () => {
  const { en } = require('../en');

  it('writes check-in with a non-breaking hyphen', () => {
    const text = JSON.stringify(en);
    expect(text).not.toMatch(/check-in/i);
    expect(text.match(/check\u2011in/gi)?.length).toBeGreaterThanOrEqual(6);
  });

  /** Round 15 (P3-4): a centred header ended on "Focus warm-" at 1.8x to 2x; "short- / video" broke at 1.35x. */
  it('writes warm-up and short-video with a non-breaking hyphen', () => {
    const text = JSON.stringify(en);
    expect(text).not.toMatch(/warm-up|short-video/i);
    expect(text.match(/warm\u2011up/gi)?.length).toBeGreaterThanOrEqual(4);
  });
});

/** Round 13 (P3): one-line exercise labels were cut off ("Exercise 3 · Processing spe…"); they use short skill names. */
describe('short skill names', () => {
  const { en } = require('../en');
  const { ar } = require('../ar');

  it('has a short name for every skill, short enough for one line', () => {
    for (const lang of [en, ar]) {
      expect(Object.keys(lang.skillsShort).sort()).toEqual(['deep', 'focus', 'logic', 'memory', 'speed']);
      for (const name of Object.values(lang.skillsShort) as string[]) expect(name.length).toBeLessThanOrEqual(14);
    }
    expect(en.skillsShort.speed).toBe('Speed');
    expect(ar.skillsShort.speed).toBe('السرعة');
  });
});

/** Round 13 (P3): Today says "View training" and opens "Daily training", so no screen calls it a plan any more. */
describe('training, not plan', () => {
  const { en } = require('../en');
  const { ar } = require('../ar');
  const values = (o: object): string[] => Object.values(o).flatMap((v) => (typeof v === 'string' ? [v] : values(v)));

  /** Round 14 (P3): "plans" stayed on About, Privacy, the delete dialog and the premium list. */
  it('never calls the daily training a plan', () => {
    const { aboutPage } = require('@/content/about');
    const { privacyPolicy } = require('@/content/privacy');
    for (const [lang, extra] of [
      ['en', [aboutPage.en, privacyPolicy.en]],
      ['ar', [aboutPage.ar, privacyPolicy.ar]],
    ] as const) {
      const all = [...values(lang === 'en' ? en : ar), ...extra.flatMap(values)];
      expect(all.filter((v) => (lang === 'en' ? /\bplans?\b/i : /خط(ة|ت|ط)/).test(v))).toEqual([]);
    }
  });

  it('writes skill names in sentence case', () => {
    expect(values(en).filter((v) => v.includes('Deep Focus'))).toEqual([]);
  });

  it('names onboarding goals as outcomes, not as skill names', () => {
    for (const lang of [en, ar]) {
      const skills = Object.values(lang.skills);
      for (const goal of [lang.onboarding.goalFocus, lang.onboarding.goalMemory, lang.onboarding.goalCalm]) expect(skills).not.toContain(goal);
    }
  });
});
