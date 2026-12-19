import { buildStory, makeFacts, makeStory, paramsFor, type Lang } from './engine';
import { makeCtx, NAMES, TEMPLATE_IDS, TEMPLATES, type Facts } from './stories';

const LANGS: Lang[] = ['en', 'ar'];
const stripArticle = (s: string) => s.toLowerCase().replace(/^(a|an) /, '');

describe('read-remember engine', () => {
  it('grows the story and the quiz with level', () => {
    expect(paramsFor(1, false, 1)).toEqual({ sentences: 3, questions: 3, order: false, inference: false });
    expect(paramsFor(4, false, 1)).toEqual({ sentences: 5, questions: 4, order: false, inference: false });
    expect(paramsFor(5, false, 1)).toEqual({ sentences: 5, questions: 4, order: true, inference: false });
    expect(paramsFor(8, false, 1)).toEqual({ sentences: 7, questions: 5, order: true, inference: true });
    expect(paramsFor(10, false, 1)).toEqual({ sentences: 9, questions: 5, order: true, inference: true });
    expect(paramsFor(9, true, 1).sentences).toBe(7);
  });

  it('is deterministic, and the same seed tells the same story in both languages', () => {
    const p = paramsFor(9, false, 1);
    expect(makeStory(p, 11, 'en')).toEqual(makeStory(p, 11, 'en'));
    const en = makeStory(p, 11, 'en');
    const ar = makeStory(p, 11, 'ar');
    expect(ar.facts).toEqual(en.facts);
    expect(ar.questions.map((q) => [q.id, q.answer])).toEqual(en.questions.map((q) => [q.id, q.answer]));
  });

  it('uses every template', () => {
    const seen = new Set(Array.from({ length: 60 }, (_, s) => makeFacts(s + 1).template));
    expect([...seen].sort()).toEqual([...TEMPLATE_IDS].sort());
  });

  it('every question has 4 distinct options with exactly one correct answer, taken from the story', () => {
    for (let level = 1; level <= 10; level++) {
      const p = paramsFor(level, false, 1);
      for (let seed = 1; seed <= 40; seed++) {
        for (const lang of LANGS) {
          const st = makeStory(p, seed * 13 + level, lang);
          expect(st.sentences).toHaveLength(p.sentences);
          expect(st.questions).toHaveLength(p.questions);
          expect(st.questions.filter((q) => q.kind === 'order')).toHaveLength(p.order ? 1 : 0);
          expect(st.questions.filter((q) => q.kind === 'inference')).toHaveLength(p.inference ? 1 : 0);
          const text = st.sentences.join(' ').toLowerCase();
          const all = [...st.sentences, ...st.questions.flatMap((q) => [q.prompt, ...q.options])];
          for (const s of all) {
            expect(s).not.toMatch(/undefined|NaN|\{|\}/);
            // No leaking of the other script.
            if (lang === 'ar') expect(s).not.toMatch(/[A-Za-z]/);
            else expect(s).not.toMatch(/[\u0600-\u06FF]/);
          }
          for (const q of st.questions) {
            expect(q.options).toHaveLength(4);
            expect(new Set(q.options).size).toBe(4);
            expect(q.answer).toBeGreaterThanOrEqual(0);
            expect(q.answer).toBeLessThan(4);
            if (q.kind === 'detail' && !['hour', 'umbrella'].includes(q.id)) {
              expect(text).toContain(stripArticle(q.options[q.answer]));
            }
          }
        }
      }
    }
  });

  it('inference answers combine two facts correctly', () => {
    const p = paramsFor(10, false, 1);
    const days = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    for (let seed = 1; seed <= 30; seed++) {
      const st = makeStory(p, seed, 'en');
      const q = st.questions.find((x) => x.kind === 'inference')!;
      const f = st.facts;
      const expected = f.template === 'trip' ? days[(f.day + f.stay) % 7] : `${f.hour + f.stay}:00`;
      expect(q.options[q.answer]).toBe(expected);
    }
  });

  it('order questions point at the right event', () => {
    const p = paramsFor(10, false, 1);
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const st = makeStory(p, seed, 'en');
      const q = st.questions.find((x) => x.kind === 'order')!;
      const f = st.facts;
      const ctx = makeCtx(f, 'en');
      const label = (i: number) => TEMPLATES[f.template].events.find((e) => e.id === f.events[i])!.label!(ctx);
      const answer = q.options[q.answer];
      kinds.add(q.id);
      if (q.id === 'order-first') expect(answer).toBe(label(0));
      else if (q.id === 'order-last') expect(answer).toBe(label(4));
      else {
        const ref = [0, 1, 2, 3].find((i) => q.prompt.endsWith(`${label(i)}?`))!;
        expect(ref).toBeDefined();
        expect(answer).toBe(label(ref + 1));
        expect(q.options).not.toContain(label(ref));
      }
    }
    expect(kinds.size).toBe(3);
  });

  it('Arabic verbs and pronouns agree with each person', () => {
    const sara = NAMES.findIndex((n) => n.en === 'Sara');
    const omar = NAMES.findIndex((n) => n.en === 'Omar');
    const huda = NAMES.findIndex((n) => n.en === 'Huda');
    const facts: Facts = {
      template: 'market',
      hero: sara,
      friend: omar,
      third: huda,
      day: 0,
      hour: 9,
      stay: 2,
      events: ['fruit', 'object', 'teacher', 'cafe', 'bread'],
      v: { fruit: 0, object: 0, objColor: 1, drink: 2, carrier: 1, catColor: 4, fruitN: 6, objN: 4, breadN: 3 },
    };
    const ar = buildStory(facts, paramsFor(10, false, 1), 1, 'ar').sentences;
    expect(ar).toEqual([
      'في يوم السبت، ذهبت سارة إلى السوق مع صديقها عمر في الساعة 9.',
      'أولا، اشترت سارة 6 حبات تفاح.',
      'ثم اختار عمر 4 أقلام زرقاء.',
      'بعد ذلك، قابلت سارة معلمتها الأستاذة هدى قرب المخبز.',
      'لاحقا، جلست سارة في مقهى صغير وشربت الشاي.',
      'وفي النهاية، اشترت سارة 3 أرغفة خبز لجدتها.',
      'بقيت سارة في السوق ساعتين.',
      'حمل عمر الأكياس الثقيلة.',
      'في طريق العودة، رأت سارة قطة صغيرة بيضاء.',
    ]);
    const en = buildStory(facts, paramsFor(10, false, 1), 1, 'en').sentences;
    expect(en.slice(0, 4)).toEqual([
      "On Saturday at 9 o'clock, Sara went to the market with her friend Omar.",
      'First, Sara bought 6 apples.',
      'Then Omar chose 4 blue pencils.',
      'After that, Sara met her teacher, Ms. Huda, near the bakery.',
    ]);
    // Swap genders: a male hero with a female friend.
    const male = buildStory({ ...facts, hero: omar, friend: sara, events: ['object', 'fruit', 'cafe', 'teacher', 'bread'] }, paramsFor(10, false, 1), 1, 'ar').sentences;
    expect(male[0]).toBe('في يوم السبت، ذهب عمر إلى السوق مع صديقته سارة في الساعة 9.');
    expect(male[1]).toBe('أولا، اختارت سارة 4 أقلام زرقاء.');
    expect(male[4]).toBe('لاحقا، قابل عمر معلمته الأستاذة هدى قرب المخبز.');
  });
});
