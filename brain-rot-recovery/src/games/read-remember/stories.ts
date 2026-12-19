/**
 * Story bank for Read & Remember.
 *
 * Facts are generated once (language-neutral numbers / indices), then rendered
 * in English or Arabic. Arabic sentences agree in gender with whoever is the
 * subject (hero, friend, teacher), and numbers are written as digits followed
 * by a plural noun (counts are kept between 3 and 9 so the plural is always
 * the right form). Every question offers values from one category, so options
 * are always the same kind of thing and exactly one is correct.
 */
import type { Rng } from '@/core/rng';

export type Lang = 'en' | 'ar';
type G = 'm' | 'f';

export const NAMES: { g: G; en: string; ar: string }[] = [
  { g: 'm', en: 'Omar', ar: 'عمر' },
  { g: 'm', en: 'Yusuf', ar: 'يوسف' },
  { g: 'm', en: 'Khalid', ar: 'خالد' },
  { g: 'm', en: 'Ali', ar: 'علي' },
  { g: 'm', en: 'Sami', ar: 'سامي' },
  { g: 'm', en: 'Adam', ar: 'آدم' },
  { g: 'm', en: 'Faisal', ar: 'فيصل' },
  { g: 'm', en: 'Majid', ar: 'ماجد' },
  { g: 'f', en: 'Sara', ar: 'سارة' },
  { g: 'f', en: 'Layla', ar: 'ليلى' },
  { g: 'f', en: 'Maryam', ar: 'مريم' },
  { g: 'f', en: 'Noor', ar: 'نور' },
  { g: 'f', en: 'Huda', ar: 'هدى' },
  { g: 'f', en: 'Lina', ar: 'لينا' },
  { g: 'f', en: 'Reem', ar: 'ريم' },
  { g: 'f', en: 'Salma', ar: 'سلمى' },
];

const DAYS = [
  { en: 'Saturday', ar: 'السبت' },
  { en: 'Sunday', ar: 'الأحد' },
  { en: 'Monday', ar: 'الاثنين' },
  { en: 'Tuesday', ar: 'الثلاثاء' },
  { en: 'Wednesday', ar: 'الأربعاء' },
  { en: 'Thursday', ar: 'الخميس' },
  { en: 'Friday', ar: 'الجمعة' },
];

/** m = masculine singular, f = feminine singular (also used for non-human plurals). */
const COLORS = [
  { en: 'red', m: 'أحمر', f: 'حمراء' },
  { en: 'blue', m: 'أزرق', f: 'زرقاء' },
  { en: 'green', m: 'أخضر', f: 'خضراء' },
  { en: 'yellow', m: 'أصفر', f: 'صفراء' },
  { en: 'white', m: 'أبيض', f: 'بيضاء' },
  { en: 'black', m: 'أسود', f: 'سوداء' },
  { en: 'purple', m: 'بنفسجي', f: 'بنفسجية' },
  { en: 'grey', m: 'رمادي', f: 'رمادية' },
  { en: 'brown', m: 'بني', f: 'بنية' },
];
/** Colours that make sense for a real cat / sea shells (drawings, doors and scarves can be any colour). */
const CAT_COLORS = [4, 5, 7, 8];
const SHELL_COLORS = [3, 4, 7, 8];

const FRUITS = [
  { en: 'apples', ar: 'تفاح' },
  { en: 'oranges', ar: 'برتقال' },
  { en: 'mangoes', ar: 'مانجو' },
  { en: 'peaches', ar: 'خوخ' },
  { en: 'pomegranates', ar: 'رمان' },
];

const OBJECTS = [
  { en: 'pencils', ar: 'أقلام' },
  { en: 'notebooks', ar: 'دفاتر' },
  { en: 'balloons', ar: 'بالونات' },
  { en: 'cups', ar: 'أكواب' },
  { en: 'candles', ar: 'شموع' },
  { en: 'towels', ar: 'مناشف' },
];

const DRINKS = [
  { en: 'orange juice', ar: 'عصير البرتقال' },
  { en: 'lemon juice', ar: 'عصير الليمون' },
  { en: 'tea', ar: 'الشاي' },
  { en: 'milk', ar: 'الحليب' },
  { en: 'hot chocolate', ar: 'الشوكولاتة الساخنة' },
  { en: 'coffee', ar: 'القهوة' },
];

const CITIES = [
  { en: 'Jeddah', ar: 'جدة' },
  { en: 'Abha', ar: 'أبها' },
  { en: 'Cairo', ar: 'القاهرة' },
  { en: 'Amman', ar: 'عمان' },
  { en: 'Muscat', ar: 'مسقط' },
  { en: 'Tunis', ar: 'تونس' },
  { en: 'Rabat', ar: 'الرباط' },
  { en: 'Dubai', ar: 'دبي' },
];

const TRANSPORT = [
  { en: 'train', ar: 'بالقطار' },
  { en: 'bus', ar: 'بالحافلة' },
  { en: 'plane', ar: 'بالطائرة' },
  { en: 'car', ar: 'بالسيارة' },
];

const DISHES = [
  { en: 'grilled fish', ar: 'السمك المشوي' },
  { en: 'kabsa', ar: 'الكبسة' },
  { en: 'pasta', ar: 'المعكرونة' },
  { en: 'falafel', ar: 'الفلافل' },
  { en: 'lentil soup', ar: 'شوربة العدس' },
  { en: 'grilled chicken', ar: 'الدجاج المشوي' },
];

/** Female relatives; `ar` is the stem that takes a possessive suffix (ه / ها). */
const RELATIVES = [
  { en: 'mother', ar: 'أم' },
  { en: 'sister', ar: 'أخت' },
  { en: 'grandmother', ar: 'جدت' },
  { en: 'aunt', ar: 'خالت' },
];

const SUBJECTS = [
  { en: 'science', ar: 'العلوم' },
  { en: 'maths', ar: 'الرياضيات' },
  { en: 'history', ar: 'التاريخ' },
  { en: 'art', ar: 'الفنون' },
  { en: 'geography', ar: 'الجغرافيا' },
  { en: 'Arabic', ar: 'اللغة العربية' },
];

const SANDWICHES = [
  { en: 'a cheese sandwich', ar: 'شطيرة جبن' },
  { en: 'an egg sandwich', ar: 'شطيرة بيض' },
  { en: 'a falafel sandwich', ar: 'شطيرة فلافل' },
  { en: 'a chicken sandwich', ar: 'شطيرة دجاج' },
  { en: 'a tuna sandwich', ar: 'شطيرة تونة' },
];

/** acc = indefinite accusative (object of a verb), nom = plain form for options. */
const DRAW_ANIMALS: { en: string; g: G; acc: string; nom: string; def: string }[] = [
  { en: 'horse', g: 'm', acc: 'حصانا', nom: 'حصان', def: 'الحصان' },
  { en: 'cat', g: 'f', acc: 'قطة', nom: 'قطة', def: 'القطة' },
  { en: 'bird', g: 'm', acc: 'طائرا', nom: 'طائر', def: 'الطائر' },
  { en: 'fish', g: 'f', acc: 'سمكة', nom: 'سمكة', def: 'السمكة' },
  { en: 'lion', g: 'm', acc: 'أسدا', nom: 'أسد', def: 'الأسد' },
  { en: 'butterfly', g: 'f', acc: 'فراشة', nom: 'فراشة', def: 'الفراشة' },
];

const SPORTS = [
  { en: 'football', ar: 'كرة القدم' },
  { en: 'basketball', ar: 'كرة السلة' },
  { en: 'handball', ar: 'كرة اليد' },
  { en: 'volleyball', ar: 'الكرة الطائرة' },
];

const COOK = [
  { en: 'soup', ar: 'الحساء' },
  { en: 'bread', ar: 'الخبز' },
  { en: 'maamoul', ar: 'المعمول' },
  { en: 'pancakes', ar: 'الفطائر' },
  { en: 'rice pudding', ar: 'الأرز بالحليب' },
];

const BOARD_GAMES = [
  { en: 'chess', ar: 'الشطرنج' },
  { en: 'dominoes', ar: 'الدومينو' },
  { en: 'cards', ar: 'الورق' },
  { en: 'a word game', ar: 'لعبة الكلمات' },
];

const STORY_ANIMALS = [
  { en: 'lion', ar: 'الأسد' },
  { en: 'elephant', ar: 'الفيل' },
  { en: 'fox', ar: 'الثعلب' },
  { en: 'camel', ar: 'الجمل' },
  { en: 'turtle', ar: 'السلحفاة' },
  { en: 'rabbit', ar: 'الأرنب' },
];

const UMBRELLA_REASONS = [
  { en: 'Because it rained', ar: 'لأن السماء أمطرت' },
  { en: 'Because the sun was very hot', ar: 'لأن الشمس كانت حارة جدا' },
  { en: 'As a gift for a friend', ar: 'لتقديمها هدية لصديق' },
  { en: 'Because the wind was strong', ar: 'لأن الرياح كانت قوية' },
];

// ---------------------------------------------------------------------------

export type TemplateId = 'market' | 'trip' | 'school' | 'visit';
export const TEMPLATE_IDS: TemplateId[] = ['market', 'trip', 'school', 'visit'];

export interface Facts {
  template: TemplateId;
  hero: number;
  friend: number;
  /** A third person (teacher) — never the hero or the friend. */
  third: number;
  day: number;
  hour: number;
  /** Hours (or nights for a trip). */
  stay: number;
  /** All event ids of the template, in story order; the story uses the first k. */
  events: string[];
  /** Slot values: pool indices or plain numbers. */
  v: Record<string, number>;
}

export interface Ctx {
  lang: Lang;
  f: Facts;
  H: string;
  F: string;
  /** Pick by the hero's gender (Arabic verbs and suffixes). */
  h: (m: string, f: string) => string;
  /** Pick by the friend's gender. */
  fr: (m: string, f: string) => string;
  /** English possessive for the hero. */
  his: string;
  His: string;
  /** Arabic possessive suffix for the hero (ه / ها). */
  hs: string;
}

export function makeCtx(f: Facts, lang: Lang): Ctx {
  const hero = NAMES[f.hero];
  const friend = NAMES[f.friend];
  const h = (m: string, fm: string) => (hero.g === 'm' ? m : fm);
  return {
    lang,
    f,
    H: hero[lang],
    F: friend[lang],
    h,
    fr: (m, fm) => (friend.g === 'm' ? m : fm),
    his: h('his', 'her'),
    His: h('His', 'Her'),
    hs: h('ه', 'ها'),
  };
}

type Val = number;

export interface QDef {
  id: string;
  prompt: (c: Ctx) => string;
  answer: (f: Facts) => Val;
  /** Three distinct wrong values (story values first, so lures are plausible). */
  distractors: (f: Facts, rng: Rng) => Val[];
  show: (c: Ctx, v: Val) => string;
}

export interface SentenceDef {
  id: string;
  text: (c: Ctx, connective: string) => string;
  /** Short description used as an option in order questions (events only). */
  label?: (c: Ctx) => string;
  questions: QDef[];
}

export interface TemplateDef {
  id: TemplateId;
  hours: [number, number];
  stays: [number, number];
  slots: (rng: Rng) => Record<string, number>;
  intro: SentenceDef;
  events: SentenceDef[];
  /** In inclusion priority (the first one carries the inference fact). */
  extras: SentenceDef[];
  /** Display order of extras (ids). */
  extrasOrder: string[];
  inference: QDef;
}

// --- helpers ---------------------------------------------------------------

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const an = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a');
const pickL = (w: { en: string; ar: string }, lang: Lang) => w[lang];

/** Distinct values from `pool`, story lures first, never the answer. */
function choose(rng: Rng, answer: Val, lures: Val[], pool: Val[]): Val[] {
  const out: Val[] = [];
  for (const v of [...rng.shuffle(lures), ...rng.shuffle(pool)]) {
    if (out.length >= 3) break;
    if (v !== answer && !out.includes(v)) out.push(v);
  }
  return out;
}

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const poolOf = (n: number) => range(0, n - 1);

/** Count distractors: other counts in the story first, then near values. */
function countDistractors(rng: Rng, n: number, others: number[]): Val[] {
  const near = [n - 1, n + 1, n - 2, n + 2, n + 3].filter((x) => x >= 1 && x <= 15);
  return choose(rng, n, others.filter((x) => x >= 1), near);
}

/** Distinct counts 3..9 for the given slot names. */
function counts(rng: Rng, names: string[]): Record<string, number> {
  const vals = rng.sample(range(3, 9), names.length);
  return Object.fromEntries(names.map((k, i) => [k, vals[i]]));
}

const dayText = (c: Ctx, d: number) => pickL(DAYS[d], c.lang);
const hourText = (h: number) => `${h}:00`;
const hoursAr = (d: number) => (d === 2 ? 'ساعتين' : `${d} ساعات`);
const nightsAr = (d: number) => (d === 2 ? 'ليلتين' : `${d} ليال`);
const colorText = (c: Ctx, i: number, agree: G) => (c.lang === 'en' ? COLORS[i].en : COLORS[i][agree]);
const colorOption = (c: Ctx, i: number, agree: G) => (c.lang === 'en' ? cap(COLORS[i].en) : COLORS[i][agree]);
const nameOf = (c: Ctx, i: number) => NAMES[i][c.lang];
const titled = (c: Ctx, i: number) => {
  const p = NAMES[i];
  return c.lang === 'en' ? `${p.g === 'm' ? 'Mr.' : 'Ms.'} ${p.en}` : `${p.g === 'm' ? 'الأستاذ' : 'الأستاذة'} ${p.ar}`;
};
/** "his friend" / "صديقها" etc. */
const friendWord = (c: Ctx) => (c.lang === 'en' ? `${c.his} friend` : `${c.fr('صديق', 'صديقت')}${c.hs}`);

/** Name distractors: the people of the story first (minus excluded), then anyone. */
function nameDistractors(rng: Rng, f: Facts, answer: number, exclude: number[]): Val[] {
  const pool = poolOf(NAMES.length).filter((i) => !exclude.includes(i));
  const lures = [f.hero, f.friend].filter((i) => !exclude.includes(i));
  return choose(rng, answer, lures, pool);
}

function dayQ(id: string, prompt: QDef['prompt']): QDef {
  return {
    id,
    prompt,
    answer: (f) => f.day,
    distractors: (f, rng) => choose(rng, f.day, [(f.day + 1) % 7, (f.day + 6) % 7], poolOf(7)),
    show: dayText,
  };
}

function hourQ(id: string, prompt: QDef['prompt']): QDef {
  return {
    id,
    prompt,
    answer: (f) => f.hour,
    distractors: (f, rng) => choose(rng, f.hour, [f.hour + 1, f.hour - 1, f.hour + f.stay], [f.hour + 2, f.hour - 2]),
    show: (_c, v) => hourText(v),
  };
}

function friendQ(id: string, prompt: QDef['prompt']): QDef {
  return {
    id,
    prompt,
    answer: (f) => f.friend,
    distractors: (f, rng) => nameDistractors(rng, f, f.friend, [f.hero, f.third]),
    show: nameOf,
  };
}

/** "Who did X?" where the doer is the hero or the friend (slot value 0 / 1). */
function whoQ(id: string, slot: string, prompt: QDef['prompt']): QDef {
  const who = (f: Facts) => (f.v[slot] === 0 ? f.hero : f.friend);
  return {
    id,
    prompt,
    answer: who,
    distractors: (f, rng) => nameDistractors(rng, f, who(f), [f.third]),
    show: nameOf,
  };
}

function poolQ(id: string, slot: string, size: number, prompt: QDef['prompt'], show: QDef['show']): QDef {
  return {
    id,
    prompt,
    answer: (f) => f.v[slot],
    distractors: (f, rng) => choose(rng, f.v[slot], [], poolOf(size)),
    show,
  };
}

function colorQ(id: string, slot: string, agree: (f: Facts) => G, prompt: QDef['prompt'], lureSlots: string[] = []): QDef {
  return {
    id,
    prompt,
    answer: (f) => f.v[slot],
    distractors: (f, rng) => choose(rng, f.v[slot], lureSlots.map((s) => f.v[s]), poolOf(COLORS.length)),
    show: (c, v) => colorOption(c, v, agree(c.f)),
  };
}

function countQ(id: string, slot: string, otherSlots: string[], prompt: QDef['prompt']): QDef {
  return {
    id,
    prompt,
    answer: (f) => f.v[slot],
    distractors: (f, rng) => countDistractors(rng, f.v[slot], otherSlots.map((s) => f.v[s])),
    show: (_c, v) => String(v),
  };
}

/** The doer slot (0 = hero, 1 = friend) as Ctx-like helpers. */
function doer(c: Ctx, slot: string) {
  const i = c.f.v[slot] === 0 ? c.f.hero : c.f.friend;
  const p = NAMES[i];
  return { name: p[c.lang], v: (m: string, f: string) => (p.g === 'm' ? m : f), his: p.g === 'm' ? 'his' : 'her', s: p.g === 'm' ? 'ه' : 'ها' };
}

// --- Template 1: the market -------------------------------------------------

const MARKET_COUNTS = ['fruitN', 'objN', 'breadN'];

const market: TemplateDef = {
  id: 'market',
  hours: [8, 10],
  stays: [2, 3],
  slots: (rng) => ({
    fruit: rng.int(0, FRUITS.length - 1),
    object: rng.int(0, OBJECTS.length - 1),
    objColor: rng.int(0, 6),
    drink: rng.int(0, DRINKS.length - 1),
    carrier: rng.int(0, 1),
    catColor: rng.pick(CAT_COLORS),
    ...counts(rng, MARKET_COUNTS),
  }),
  intro: {
    id: 'intro',
    text: (c) =>
      c.lang === 'en'
        ? `On ${dayText(c, c.f.day)} at ${c.f.hour} o'clock, ${c.H} went to the market with ${friendWord(c)} ${c.F}.`
        : `في يوم ${dayText(c, c.f.day)}، ${c.h('ذهب', 'ذهبت')} ${c.H} إلى السوق مع ${friendWord(c)} ${c.F} في الساعة ${c.f.hour}.`,
    questions: [
      dayQ('day', (c) => (c.lang === 'en' ? `On which day did ${c.H} go to the market?` : `في أي يوم ${c.h('ذهب', 'ذهبت')} ${c.H} إلى السوق؟`)),
      friendQ('friend', (c) => (c.lang === 'en' ? `Who went to the market with ${c.H}?` : `من ذهب مع ${c.H} إلى السوق؟`)),
      hourQ('hour', (c) => (c.lang === 'en' ? `At what time did ${c.H} go to the market?` : `في أي ساعة ${c.h('ذهب', 'ذهبت')} ${c.H} إلى السوق؟`)),
    ],
  },
  events: [
    {
      id: 'fruit',
      text: (c, k) => {
        const fr = FRUITS[c.f.v.fruit];
        return c.lang === 'en'
          ? `${k} ${c.H} bought ${c.f.v.fruitN} ${fr.en}.`
          : `${k} ${c.h('اشترى', 'اشترت')} ${c.H} ${c.f.v.fruitN} حبات ${fr.ar}.`;
      },
      label: (c) =>
        c.lang === 'en' ? `${c.H} bought ${FRUITS[c.f.v.fruit].en}` : `${c.h('اشترى', 'اشترت')} ${c.H} ال${FRUITS[c.f.v.fruit].ar}`,
      questions: [
        countQ('fruitN', 'fruitN', ['objN', 'breadN'], (c) =>
          c.lang === 'en'
            ? `How many ${FRUITS[c.f.v.fruit].en} did ${c.H} buy?`
            : `ما عدد حبات ال${FRUITS[c.f.v.fruit].ar} التي ${c.h('اشتراها', 'اشترتها')} ${c.H}؟`,
        ),
        poolQ(
          'fruit',
          'fruit',
          FRUITS.length,
          (c) => (c.lang === 'en' ? `Which fruit did ${c.H} buy?` : `ما الفاكهة التي ${c.h('اشتراها', 'اشترتها')} ${c.H}؟`),
          (c, v) => (c.lang === 'en' ? cap(FRUITS[v].en) : FRUITS[v].ar),
        ),
      ],
    },
    {
      id: 'object',
      text: (c, k) => {
        const o = OBJECTS[c.f.v.object];
        return c.lang === 'en'
          ? `${k} ${c.F} chose ${c.f.v.objN} ${colorText(c, c.f.v.objColor, 'f')} ${o.en}.`
          : `${k} ${c.fr('اختار', 'اختارت')} ${c.F} ${c.f.v.objN} ${o.ar} ${colorText(c, c.f.v.objColor, 'f')}.`;
      },
      label: (c) => (c.lang === 'en' ? `${c.F} chose ${OBJECTS[c.f.v.object].en}` : `${c.fr('اختار', 'اختارت')} ${c.F} ال${OBJECTS[c.f.v.object].ar}`),
      questions: [
        colorQ(
          'objColor',
          'objColor',
          () => 'f',
          (c) => (c.lang === 'en' ? `What colour were the ${OBJECTS[c.f.v.object].en}?` : `ما لون ال${OBJECTS[c.f.v.object].ar}؟`),
          ['catColor'],
        ),
        {
          id: 'objWho',
          prompt: (c) => (c.lang === 'en' ? `Who chose the ${OBJECTS[c.f.v.object].en}?` : `من اختار ال${OBJECTS[c.f.v.object].ar}؟`),
          answer: (f) => f.friend,
          distractors: (f, rng) => nameDistractors(rng, f, f.friend, [f.third]),
          show: nameOf,
        },
        countQ('objN', 'objN', ['fruitN', 'breadN'], (c) =>
          c.lang === 'en'
            ? `How many ${OBJECTS[c.f.v.object].en} did ${c.F} choose?`
            : `ما عدد ال${OBJECTS[c.f.v.object].ar} التي ${c.fr('اختارها', 'اختارتها')} ${c.F}؟`,
        ),
      ],
    },
    {
      id: 'cafe',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.H} sat in a small café and drank ${DRINKS[c.f.v.drink].en}.`
          : `${k} ${c.h('جلس', 'جلست')} ${c.H} في مقهى صغير ${c.h('وشرب', 'وشربت')} ${DRINKS[c.f.v.drink].ar}.`,
      label: (c) => (c.lang === 'en' ? `${c.H} had a drink at a café` : `${c.h('جلس', 'جلست')} ${c.H} في المقهى`),
      questions: [
        poolQ(
          'drink',
          'drink',
          DRINKS.length,
          (c) => (c.lang === 'en' ? `What did ${c.H} drink at the café?` : `ماذا ${c.h('شرب', 'شربت')} ${c.H} في المقهى؟`),
          (c, v) => (c.lang === 'en' ? cap(DRINKS[v].en) : DRINKS[v].ar),
        ),
      ],
    },
    {
      id: 'teacher',
      text: (c, k) => {
        const t = NAMES[c.f.third];
        return c.lang === 'en'
          ? `${k} ${c.H} met ${c.his} teacher, ${titled(c, c.f.third)}, near the bakery.`
          : `${k} ${c.h('قابل', 'قابلت')} ${c.H} ${t.g === 'm' ? 'معلم' : 'معلمت'}${c.hs} ${titled(c, c.f.third)} قرب المخبز.`;
      },
      label: (c) =>
        c.lang === 'en' ? `${c.H} met ${c.his} teacher` : `${c.h('قابل', 'قابلت')} ${c.H} ${NAMES[c.f.third].g === 'm' ? 'معلم' : 'معلمت'}${c.hs}`,
      questions: [
        {
          id: 'teacher',
          prompt: (c) => (c.lang === 'en' ? `Whom did ${c.H} meet near the bakery?` : `من ${c.h('قابل', 'قابلت')} ${c.H} قرب المخبز؟`),
          answer: (f) => f.third,
          distractors: (f, rng) => choose(rng, f.third, [], poolOf(NAMES.length).filter((i) => i !== f.hero && i !== f.friend)),
          show: titled,
        },
      ],
    },
    {
      id: 'bread',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.H} bought ${c.f.v.breadN} loaves of bread for ${c.his} grandmother.`
          : `${k} ${c.h('اشترى', 'اشترت')} ${c.H} ${c.f.v.breadN} أرغفة خبز لجدت${c.hs}.`,
      label: (c) => (c.lang === 'en' ? `${c.H} bought bread` : `${c.h('اشترى', 'اشترت')} ${c.H} الخبز`),
      questions: [
        countQ('breadN', 'breadN', ['fruitN', 'objN'], (c) =>
          c.lang === 'en'
            ? `How many loaves of bread did ${c.H} buy?`
            : `ما عدد أرغفة الخبز التي ${c.h('اشتراها', 'اشترتها')} ${c.H}؟`,
        ),
      ],
    },
  ],
  extras: [
    {
      id: 'stay',
      text: (c) =>
        c.lang === 'en' ? `${c.H} stayed at the market for ${c.f.stay} hours.` : `${c.h('بقي', 'بقيت')} ${c.H} في السوق ${hoursAr(c.f.stay)}.`,
      questions: [],
    },
    {
      id: 'bags',
      text: (c) => {
        const d = doer(c, 'carrier');
        return c.lang === 'en' ? `${d.name} carried the heavy bags.` : `${d.v('حمل', 'حملت')} ${d.name} الأكياس الثقيلة.`;
      },
      questions: [whoQ('carrier', 'carrier', (c) => (c.lang === 'en' ? 'Who carried the heavy bags?' : 'من حمل الأكياس الثقيلة؟'))],
    },
    {
      id: 'cat',
      text: (c) =>
        c.lang === 'en'
          ? `On the way home, ${c.H} saw a small ${colorText(c, c.f.v.catColor, 'f')} cat.`
          : `في طريق العودة، ${c.h('رأى', 'رأت')} ${c.H} قطة صغيرة ${colorText(c, c.f.v.catColor, 'f')}.`,
      questions: [
        colorQ('catColor', 'catColor', () => 'f', (c) => (c.lang === 'en' ? 'What colour was the cat?' : 'ما لون القطة؟'), ['objColor']),
      ],
    },
  ],
  extrasOrder: ['stay', 'bags', 'cat'],
  inference: {
    id: 'leave',
    prompt: (c) => (c.lang === 'en' ? `At what time did ${c.H} leave the market?` : `في أي ساعة ${c.h('غادر', 'غادرت')} ${c.H} السوق؟`),
    answer: (f) => f.hour + f.stay,
    distractors: (f, rng) => choose(rng, f.hour + f.stay, [f.hour, f.hour + f.stay + 1, f.hour + f.stay - 1], [f.hour + f.stay + 2]),
    show: (_c, v) => hourText(v),
  },
};

// --- Template 2: a trip -----------------------------------------------------

const trip: TemplateDef = {
  id: 'trip',
  hours: [8, 8],
  stays: [2, 4],
  slots: (rng) => ({
    city: rng.int(0, CITIES.length - 1),
    transport: rng.int(0, TRANSPORT.length - 1),
    shellColor: rng.pick(SHELL_COLORS),
    dish: rng.int(0, DISHES.length - 1),
    scarfColor: rng.int(0, COLORS.length - 1),
    relative: rng.int(0, RELATIVES.length - 1),
    room: rng.int(1, 4) * 100 + rng.int(1, 30),
    ...counts(rng, ['photoN', 'shellN', 'birdN']),
  }),
  intro: {
    id: 'intro',
    text: (c) =>
      c.lang === 'en'
        ? `On ${dayText(c, c.f.day)}, ${c.H} travelled to ${CITIES[c.f.v.city].en} by ${TRANSPORT[c.f.v.transport].en} with ${friendWord(c)} ${c.F}.`
        : `يوم ${dayText(c, c.f.day)}، ${c.h('سافر', 'سافرت')} ${c.H} إلى ${CITIES[c.f.v.city].ar} ${TRANSPORT[c.f.v.transport].ar} مع ${friendWord(c)} ${c.F}.`,
    questions: [
      dayQ('day', (c) => (c.lang === 'en' ? `On which day did ${c.H} travel?` : `في أي يوم ${c.h('سافر', 'سافرت')} ${c.H}؟`)),
      poolQ(
        'city',
        'city',
        CITIES.length,
        (c) => (c.lang === 'en' ? `Where did ${c.H} travel to?` : `إلى أين ${c.h('سافر', 'سافرت')} ${c.H}؟`),
        (c, v) => pickL(CITIES[v], c.lang),
      ),
      poolQ(
        'transport',
        'transport',
        TRANSPORT.length,
        (c) => (c.lang === 'en' ? `How did ${c.H} travel?` : `كيف ${c.h('سافر', 'سافرت')} ${c.H}؟`),
        (c, v) => (c.lang === 'en' ? `By ${TRANSPORT[v].en}` : TRANSPORT[v].ar),
      ),
      friendQ('friend', (c) => (c.lang === 'en' ? `Who travelled with ${c.H}?` : `من سافر مع ${c.H}؟`)),
    ],
  },
  events: [
    {
      id: 'museum',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.H} visited an old museum and took ${c.f.v.photoN} photos.`
          : `${k} ${c.h('زار', 'زارت')} ${c.H} متحفا قديما ${c.h('والتقط', 'والتقطت')} ${c.f.v.photoN} صور.`,
      label: (c) => (c.lang === 'en' ? `${c.H} visited a museum` : `${c.h('زار', 'زارت')} ${c.H} المتحف`),
      questions: [
        countQ('photoN', 'photoN', ['shellN', 'birdN'], (c) =>
          c.lang === 'en'
            ? `How many photos did ${c.H} take at the museum?`
            : `ما عدد الصور التي ${c.h('التقطها', 'التقطتها')} ${c.H} في المتحف؟`,
        ),
      ],
    },
    {
      id: 'beach',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.H} walked along the beach and collected ${c.f.v.shellN} ${colorText(c, c.f.v.shellColor, 'f')} shells.`
          : `${k} ${c.h('مشى', 'مشت')} ${c.H} على الشاطئ ${c.h('وجمع', 'وجمعت')} ${c.f.v.shellN} أصداف ${colorText(c, c.f.v.shellColor, 'f')}.`,
      label: (c) => (c.lang === 'en' ? `${c.H} collected shells on the beach` : `${c.h('جمع', 'جمعت')} ${c.H} الأصداف على الشاطئ`),
      questions: [
        colorQ('shellColor', 'shellColor', () => 'f', (c) => (c.lang === 'en' ? 'What colour were the shells?' : 'ما لون الأصداف؟'), ['scarfColor']),
        countQ('shellN', 'shellN', ['photoN', 'birdN'], (c) =>
          c.lang === 'en' ? `How many shells did ${c.H} collect?` : `ما عدد الأصداف التي ${c.h('جمعها', 'جمعتها')} ${c.H}؟`,
        ),
      ],
    },
    {
      id: 'restaurant',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.F} ordered ${DISHES[c.f.v.dish].en} at a busy restaurant.`
          : `${k} ${c.fr('طلب', 'طلبت')} ${c.F} ${DISHES[c.f.v.dish].ar} في مطعم مزدحم.`,
      label: (c) => (c.lang === 'en' ? `${c.F} ordered food at a restaurant` : `${c.fr('طلب', 'طلبت')} ${c.F} الطعام في المطعم`),
      questions: [
        poolQ(
          'dish',
          'dish',
          DISHES.length,
          (c) => (c.lang === 'en' ? `What did ${c.F} order at the restaurant?` : `ماذا ${c.fr('طلب', 'طلبت')} ${c.F} في المطعم؟`),
          (c, v) => (c.lang === 'en' ? cap(DISHES[v].en) : DISHES[v].ar),
        ),
      ],
    },
    {
      id: 'scarf',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.H} bought ${an(COLORS[c.f.v.scarfColor].en)} ${COLORS[c.f.v.scarfColor].en} scarf for ${c.his} ${RELATIVES[c.f.v.relative].en}.`
          : `${k} ${c.h('اشترى', 'اشترت')} ${c.H} وشاحا ${colorText(c, c.f.v.scarfColor, 'm')} ل${RELATIVES[c.f.v.relative].ar}${c.hs}.`,
      label: (c) => (c.lang === 'en' ? `${c.H} bought a scarf` : `${c.h('اشترى', 'اشترت')} ${c.H} وشاحا`),
      questions: [
        colorQ('scarfColor', 'scarfColor', () => 'm', (c) => (c.lang === 'en' ? 'What colour was the scarf?' : 'ما لون الوشاح؟'), ['shellColor']),
        poolQ(
          'relative',
          'relative',
          RELATIVES.length,
          (c) => (c.lang === 'en' ? 'Who was the scarf for?' : 'لمن كان الوشاح؟'),
          (c, v) => (c.lang === 'en' ? `${c.His} ${RELATIVES[v].en}` : `${RELATIVES[v].ar}${c.hs}`),
        ),
      ],
    },
    {
      id: 'hill',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.H} climbed a high hill and saw ${c.f.v.birdN} birds.`
          : `${k} ${c.h('صعد', 'صعدت')} ${c.H} تلة عالية ${c.h('ورأى', 'ورأت')} ${c.f.v.birdN} طيور.`,
      label: (c) => (c.lang === 'en' ? `${c.H} climbed a hill` : `${c.h('صعد', 'صعدت')} ${c.H} التلة`),
      questions: [
        countQ('birdN', 'birdN', ['photoN', 'shellN'], (c) =>
          c.lang === 'en' ? `How many birds did ${c.H} see from the hill?` : `ما عدد الطيور التي ${c.h('رآها', 'رأتها')} ${c.H} من التلة؟`,
        ),
      ],
    },
  ],
  extras: [
    {
      id: 'stay',
      text: (c) =>
        c.lang === 'en'
          ? `${c.H} stayed there for ${c.f.stay} nights and then went back home.`
          : `${c.h('بقي', 'بقيت')} ${c.H} هناك ${nightsAr(c.f.stay)} ثم ${c.h('عاد', 'عادت')} إلى البيت.`,
      questions: [],
    },
    {
      id: 'room',
      text: (c) =>
        c.lang === 'en' ? `${c.His} hotel room number was ${c.f.v.room}.` : `كان رقم غرفت${c.hs} في الفندق ${c.f.v.room}.`,
      questions: [
        {
          id: 'room',
          prompt: (c) => (c.lang === 'en' ? `What was ${c.H}'s hotel room number?` : `ما رقم غرفة ${c.H} في الفندق؟`),
          answer: (f) => f.v.room,
          distractors: (f, rng) => {
            const r = f.v.room;
            const swapped = Math.floor(r / 100) * 100 + (r % 10) * 10 + Math.floor((r % 100) / 10);
            return choose(rng, r, [swapped, r + 100, r - 100].filter((x) => x > 100), [r + 1, r - 1, r + 10, r - 10]);
          },
          show: (_c, v) => String(v),
        },
      ],
    },
    {
      id: 'rain',
      text: (c) =>
        c.lang === 'en'
          ? `It rained on the second day, so ${c.H} bought an umbrella.`
          : `في اليوم الثاني أمطرت السماء، ${c.h('فاشترى', 'فاشترت')} ${c.H} مظلة.`,
      questions: [
        {
          id: 'umbrella',
          prompt: (c) => (c.lang === 'en' ? `Why did ${c.H} buy an umbrella?` : `لماذا ${c.h('اشترى', 'اشترت')} ${c.H} مظلة؟`),
          answer: () => 0,
          distractors: (_f, rng) => rng.shuffle([1, 2, 3]),
          show: (c, v) => pickL(UMBRELLA_REASONS[v], c.lang),
        },
      ],
    },
  ],
  extrasOrder: ['room', 'rain', 'stay'],
  inference: {
    id: 'return',
    prompt: (c) => (c.lang === 'en' ? `On which day did ${c.H} go back home?` : `في أي يوم ${c.h('عاد', 'عادت')} ${c.H} إلى البيت؟`),
    answer: (f) => (f.day + f.stay) % 7,
    distractors: (f, rng) => choose(rng, (f.day + f.stay) % 7, [f.day, (f.day + f.stay + 1) % 7, (f.day + f.stay + 6) % 7], poolOf(7)),
    show: dayText,
  },
};

// --- Template 3: a school day -----------------------------------------------

const school: TemplateDef = {
  id: 'school',
  hours: [7, 8],
  stays: [4, 5],
  slots: (rng) => ({
    subject: rng.int(0, SUBJECTS.length - 1),
    food: rng.int(0, SANDWICHES.length - 1),
    animal: rng.int(0, DRAW_ANIMALS.length - 1),
    animalColor: rng.int(0, COLORS.length - 1),
    sport: rng.int(0, SPORTS.length - 1),
    forgetter: rng.int(0, 1),
    bagColor: rng.int(0, COLORS.length - 1),
    bus: rng.int(10, 99),
    ...counts(rng, ['bookN', 'pointN']),
  }),
  intro: {
    id: 'intro',
    text: (c) =>
      c.lang === 'en'
        ? `On ${dayText(c, c.f.day)}, ${c.H} arrived at school at ${c.f.hour} o'clock with ${friendWord(c)} ${c.F}.`
        : `يوم ${dayText(c, c.f.day)}، ${c.h('وصل', 'وصلت')} ${c.H} إلى المدرسة في الساعة ${c.f.hour} مع ${friendWord(c)} ${c.F}.`,
    questions: [
      dayQ('day', (c) => (c.lang === 'en' ? `On which day did this happen?` : 'في أي يوم حدث ذلك؟')),
      friendQ('friend', (c) => (c.lang === 'en' ? `Who arrived at school with ${c.H}?` : `من وصل مع ${c.H} إلى المدرسة؟`)),
      hourQ('hour', (c) => (c.lang === 'en' ? `At what time did ${c.H} arrive at school?` : `في أي ساعة ${c.h('وصل', 'وصلت')} ${c.H} إلى المدرسة؟`)),
    ],
  },
  events: [
    {
      id: 'lesson',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.H} had ${an(SUBJECTS[c.f.v.subject].en)} ${SUBJECTS[c.f.v.subject].en} lesson with ${titled(c, c.f.third)}.`
          : `${k} ${c.h('حضر', 'حضرت')} ${c.H} درس ${SUBJECTS[c.f.v.subject].ar} مع ${titled(c, c.f.third)}.`,
      label: (c) =>
        c.lang === 'en'
          ? `${c.H} had ${an(SUBJECTS[c.f.v.subject].en)} ${SUBJECTS[c.f.v.subject].en} lesson`
          : `${c.h('حضر', 'حضرت')} ${c.H} درس ${SUBJECTS[c.f.v.subject].ar}`,
      questions: [
        poolQ(
          'subject',
          'subject',
          SUBJECTS.length,
          (c) =>
            c.lang === 'en'
              ? `Which lesson did ${c.H} have with ${titled(c, c.f.third)}?`
              : `أي درس ${c.h('حضره', 'حضرته')} ${c.H} مع ${titled(c, c.f.third)}؟`,
          (c, v) => (c.lang === 'en' ? cap(SUBJECTS[v].en) : SUBJECTS[v].ar),
        ),
        {
          id: 'teacher',
          prompt: (c) =>
            c.lang === 'en' ? `Who taught the ${SUBJECTS[c.f.v.subject].en} lesson?` : `من قدم درس ${SUBJECTS[c.f.v.subject].ar}؟`,
          answer: (f) => f.third,
          distractors: (f, rng) => choose(rng, f.third, [], poolOf(NAMES.length).filter((i) => i !== f.hero && i !== f.friend)),
          show: titled,
        },
      ],
    },
    {
      id: 'library',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.H} borrowed ${c.f.v.bookN} books from the library.`
          : `${k} ${c.h('استعار', 'استعارت')} ${c.H} ${c.f.v.bookN} كتب من المكتبة.`,
      label: (c) => (c.lang === 'en' ? `${c.H} borrowed books` : `${c.h('استعار', 'استعارت')} ${c.H} الكتب`),
      questions: [
        countQ('bookN', 'bookN', ['pointN'], (c) =>
          c.lang === 'en' ? `How many books did ${c.H} borrow?` : `ما عدد الكتب التي ${c.h('استعارها', 'استعارتها')} ${c.H}؟`,
        ),
      ],
    },
    {
      id: 'lunch',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.H} ate ${SANDWICHES[c.f.v.food].en} with ${c.F} at break time.`
          : `${k} ${c.h('تناول', 'تناولت')} ${c.H} ${SANDWICHES[c.f.v.food].ar} مع ${c.F} في الاستراحة.`,
      label: (c) => (c.lang === 'en' ? `${c.H} ate at break time` : `${c.h('تناول', 'تناولت')} ${c.H} الطعام في الاستراحة`),
      questions: [
        poolQ(
          'food',
          'food',
          SANDWICHES.length,
          (c) => (c.lang === 'en' ? `What did ${c.H} eat at break time?` : `ماذا ${c.h('تناول', 'تناولت')} ${c.H} في الاستراحة؟`),
          (c, v) => (c.lang === 'en' ? cap(SANDWICHES[v].en) : SANDWICHES[v].ar),
        ),
      ],
    },
    {
      id: 'drawing',
      text: (c, k) => {
        const a = DRAW_ANIMALS[c.f.v.animal];
        const col = colorText(c, c.f.v.animalColor, a.g);
        return c.lang === 'en'
          ? `${k} ${c.F} drew ${an(col)} ${col} ${a.en} in the art room.`
          : `${k} ${c.fr('رسم', 'رسمت')} ${c.F} ${a.acc} ${col} في غرفة الفنون.`;
      },
      label: (c) => (c.lang === 'en' ? `${c.F} drew a picture` : `${c.fr('رسم', 'رسمت')} ${c.F} لوحة`),
      questions: [
        poolQ(
          'animal',
          'animal',
          DRAW_ANIMALS.length,
          (c) => (c.lang === 'en' ? `What did ${c.F} draw?` : `ماذا ${c.fr('رسم', 'رسمت')} ${c.F}؟`),
          (c, v) => (c.lang === 'en' ? cap(`${an(DRAW_ANIMALS[v].en)} ${DRAW_ANIMALS[v].en}`) : DRAW_ANIMALS[v].nom),
        ),
        colorQ(
          'animalColor',
          'animalColor',
          (f) => DRAW_ANIMALS[f.v.animal].g,
          (c) =>
            c.lang === 'en'
              ? `What colour was the ${DRAW_ANIMALS[c.f.v.animal].en} in ${c.F}'s drawing?`
              : `ما لون ${DRAW_ANIMALS[c.f.v.animal].def} في رسمة ${c.F}؟`,
          ['bagColor'],
        ),
      ],
    },
    {
      id: 'sport',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.H} played ${SPORTS[c.f.v.sport].en} in the yard and scored ${c.f.v.pointN} points.`
          : `${k} ${c.h('لعب', 'لعبت')} ${c.H} ${SPORTS[c.f.v.sport].ar} في الساحة ${c.h('وسجل', 'وسجلت')} ${c.f.v.pointN} نقاط.`,
      label: (c) => (c.lang === 'en' ? `${c.H} played ${SPORTS[c.f.v.sport].en}` : `${c.h('لعب', 'لعبت')} ${c.H} ${SPORTS[c.f.v.sport].ar}`),
      questions: [
        poolQ(
          'sport',
          'sport',
          SPORTS.length,
          (c) => (c.lang === 'en' ? `Which sport did ${c.H} play?` : `ما الرياضة التي ${c.h('لعبها', 'لعبتها')} ${c.H}؟`),
          (c, v) => (c.lang === 'en' ? cap(SPORTS[v].en) : SPORTS[v].ar),
        ),
        countQ('pointN', 'pointN', ['bookN'], (c) =>
          c.lang === 'en' ? `How many points did ${c.H} score?` : `كم نقطة ${c.h('سجل', 'سجلت')} ${c.H}؟`,
        ),
      ],
    },
  ],
  extras: [
    {
      id: 'stay',
      text: (c) =>
        c.lang === 'en' ? `${c.H} stayed at school for ${c.f.stay} hours.` : `${c.h('بقي', 'بقيت')} ${c.H} في المدرسة ${hoursAr(c.f.stay)}.`,
      questions: [],
    },
    {
      id: 'bag',
      text: (c) => {
        const d = doer(c, 'forgetter');
        return c.lang === 'en'
          ? `${d.name} forgot ${d.his} ${colorText(c, c.f.v.bagColor, 'f')} bag in the classroom.`
          : `${d.v('نسي', 'نسيت')} ${d.name} حقيبت${d.s} ال${colorText(c, c.f.v.bagColor, 'f')} في الصف.`;
      },
      questions: [
        whoQ('forgetter', 'forgetter', (c) => (c.lang === 'en' ? 'Who forgot a bag in the classroom?' : 'من نسي حقيبته في الصف؟')),
        colorQ('bagColor', 'bagColor', () => 'f', (c) => (c.lang === 'en' ? 'What colour was the forgotten bag?' : 'ما لون الحقيبة المنسية؟'), [
          'animalColor',
        ]),
      ],
    },
    {
      id: 'bus',
      text: (c) => (c.lang === 'en' ? `The number of the school bus was ${c.f.v.bus}.` : `كان رقم حافلة المدرسة ${c.f.v.bus}.`),
      questions: [
        {
          id: 'bus',
          prompt: (c) => (c.lang === 'en' ? 'What was the number of the school bus?' : 'ما رقم حافلة المدرسة؟'),
          answer: (f) => f.v.bus,
          distractors: (f, rng) => {
            const b = f.v.bus;
            const swapped = (b % 10) * 10 + Math.floor(b / 10);
            return choose(rng, b, [swapped].filter((x) => x >= 10), [b + 1, b - 1, b + 10, b - 10, b + 2, b + 11].filter((x) => x >= 10 && x <= 99));
          },
          show: (_c, v) => String(v),
        },
      ],
    },
  ],
  extrasOrder: ['bag', 'bus', 'stay'],
  inference: {
    id: 'leave',
    prompt: (c) => (c.lang === 'en' ? `At what time did ${c.H} leave school?` : `في أي ساعة ${c.h('غادر', 'غادرت')} ${c.H} المدرسة؟`),
    answer: (f) => f.hour + f.stay,
    distractors: (f, rng) => choose(rng, f.hour + f.stay, [f.hour, f.hour + f.stay + 1, f.hour + f.stay - 1], [f.hour + f.stay + 2]),
    show: (_c, v) => hourText(v),
  },
};

// --- Template 4: visiting the grandparents ------------------------------------

const visit: TemplateDef = {
  id: 'visit',
  hours: [3, 5],
  stays: [2, 3],
  slots: (rng) => ({
    roseColor: rng.pick([0, 3, 4, 6]), // red, yellow, white, purple
    dish: rng.int(0, COOK.length - 1),
    game: rng.int(0, BOARD_GAMES.length - 1),
    winN: rng.int(3, 6),
    storyAnimal: rng.int(0, STORY_ANIMALS.length - 1),
    doorColor: rng.int(0, COLORS.length - 1),
    bringer: rng.int(0, 1),
    ...counts(rng, ['roseN', 'treeN']),
  }),
  intro: {
    id: 'intro',
    text: (c) =>
      c.lang === 'en'
        ? `On ${dayText(c, c.f.day)} at ${c.f.hour} o'clock, ${c.H} visited ${c.his} grandparents with ${c.his} cousin ${c.F}.`
        : `يوم ${dayText(c, c.f.day)}، ${c.h('زار', 'زارت')} ${c.H} بيت جد${c.hs} في الساعة ${c.f.hour} مع ${c.fr('ابن', 'ابنة')} عم${c.hs} ${c.F}.`,
    questions: [
      dayQ('day', (c) =>
        c.lang === 'en' ? `On which day did ${c.H} visit ${c.his} grandparents?` : `في أي يوم ${c.h('زار', 'زارت')} ${c.H} بيت جد${c.hs}؟`,
      ),
      friendQ('friend', (c) => (c.lang === 'en' ? `Who came with ${c.H}?` : `من جاء مع ${c.H}؟`)),
      hourQ('hour', (c) => (c.lang === 'en' ? 'At what time was the visit?' : 'في أي ساعة كانت الزيارة؟')),
    ],
  },
  events: [
    {
      id: 'roses',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.H} gave ${c.his} grandmother ${c.f.v.roseN} ${colorText(c, c.f.v.roseColor, 'f')} roses.`
          : `${k} ${c.h('أهدى', 'أهدت')} ${c.H} جدت${c.hs} ${c.f.v.roseN} ورود ${colorText(c, c.f.v.roseColor, 'f')}.`,
      label: (c) => (c.lang === 'en' ? `${c.H} gave roses to ${c.his} grandmother` : `${c.h('أهدى', 'أهدت')} ${c.H} الورود لجدت${c.hs}`),
      questions: [
        colorQ('roseColor', 'roseColor', () => 'f', (c) => (c.lang === 'en' ? 'What colour were the roses?' : 'ما لون الورود؟'), ['doorColor']),
        countQ('roseN', 'roseN', ['treeN', 'winN'], (c) =>
          c.lang === 'en' ? `How many roses did ${c.H} give?` : `ما عدد الورود التي ${c.h('أهداها', 'أهدتها')} ${c.H}؟`,
        ),
      ],
    },
    {
      id: 'trees',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.F} watered ${c.f.v.treeN} trees in the garden.`
          : `${k} ${c.fr('سقى', 'سقت')} ${c.F} ${c.f.v.treeN} أشجار في الحديقة.`,
      label: (c) => (c.lang === 'en' ? `${c.F} watered the trees` : `${c.fr('سقى', 'سقت')} ${c.F} الأشجار`),
      questions: [
        countQ('treeN', 'treeN', ['roseN', 'winN'], (c) =>
          c.lang === 'en' ? `How many trees did ${c.F} water?` : `ما عدد الأشجار التي ${c.fr('سقاها', 'سقتها')} ${c.F}؟`,
        ),
        {
          id: 'treeWho',
          prompt: (c) => (c.lang === 'en' ? 'Who watered the trees?' : 'من سقى الأشجار؟'),
          answer: (f) => f.friend,
          distractors: (f, rng) => nameDistractors(rng, f, f.friend, [f.third]),
          show: nameOf,
        },
      ],
    },
    {
      id: 'cook',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.H} helped ${c.his} grandmother make ${COOK[c.f.v.dish].en}.`
          : `${k} ${c.h('ساعد', 'ساعدت')} ${c.H} جدت${c.hs} في إعداد ${COOK[c.f.v.dish].ar}.`,
      label: (c) => (c.lang === 'en' ? `${c.H} cooked with ${c.his} grandmother` : `${c.h('ساعد', 'ساعدت')} ${c.H} جدت${c.hs} في المطبخ`),
      questions: [
        poolQ(
          'dish',
          'dish',
          COOK.length,
          (c) => (c.lang === 'en' ? `What did ${c.H} help to make?` : `ماذا ${c.h('أعد', 'أعدت')} ${c.H} مع جدت${c.hs}؟`),
          (c, v) => (c.lang === 'en' ? cap(COOK[v].en) : COOK[v].ar),
        ),
      ],
    },
    {
      id: 'game',
      text: (c, k) =>
        c.lang === 'en'
          ? `${k} ${c.H} played ${BOARD_GAMES[c.f.v.game].en} with ${c.his} grandfather and won ${c.f.v.winN} times.`
          : `${k} ${c.h('لعب', 'لعبت')} ${c.H} ${BOARD_GAMES[c.f.v.game].ar} مع جد${c.hs} ${c.h('وفاز', 'وفازت')} ${c.f.v.winN} مرات.`,
      label: (c) => (c.lang === 'en' ? `${c.H} played with ${c.his} grandfather` : `${c.h('لعب', 'لعبت')} ${c.H} مع جد${c.hs}`),
      questions: [
        poolQ(
          'game',
          'game',
          BOARD_GAMES.length,
          (c) =>
            c.lang === 'en' ? `What did ${c.H} play with ${c.his} grandfather?` : `ماذا ${c.h('لعب', 'لعبت')} ${c.H} مع جد${c.hs}؟`,
          (c, v) => (c.lang === 'en' ? cap(BOARD_GAMES[v].en) : BOARD_GAMES[v].ar),
        ),
        countQ('winN', 'winN', ['roseN', 'treeN'], (c) =>
          c.lang === 'en' ? `How many times did ${c.H} win?` : `كم مرة ${c.h('فاز', 'فازت')} ${c.H}؟`,
        ),
      ],
    },
    {
      id: 'story',
      text: (c, k) => {
        const a = STORY_ANIMALS[c.f.v.storyAnimal];
        return c.lang === 'en'
          ? `${k} ${c.H} read a story about ${an(a.en)} ${a.en} to ${c.his} little brother.`
          : `${k} ${c.h('قرأ', 'قرأت')} ${c.H} قصة عن ${a.ar} لأخي${c.hs} الصغير.`;
      },
      label: (c) => (c.lang === 'en' ? `${c.H} read a story` : `${c.h('قرأ', 'قرأت')} ${c.H} قصة`),
      questions: [
        poolQ(
          'storyAnimal',
          'storyAnimal',
          STORY_ANIMALS.length,
          (c) => (c.lang === 'en' ? 'What was the story about?' : 'عن ماذا كانت القصة؟'),
          (c, v) => (c.lang === 'en' ? cap(`${an(STORY_ANIMALS[v].en)} ${STORY_ANIMALS[v].en}`) : STORY_ANIMALS[v].ar),
        ),
      ],
    },
  ],
  extras: [
    {
      id: 'stay',
      text: (c) => (c.lang === 'en' ? `${c.H} stayed there for ${c.f.stay} hours.` : `${c.h('بقي', 'بقيت')} ${c.H} هناك ${hoursAr(c.f.stay)}.`),
      questions: [],
    },
    {
      id: 'door',
      text: (c) => {
        const col = colorText(c, c.f.v.doorColor, 'm');
        return c.lang === 'en' ? `The house had ${an(col)} ${col} door.` : `كان باب البيت ${col}.`;
      },
      questions: [
        colorQ('doorColor', 'doorColor', () => 'm', (c) => (c.lang === 'en' ? 'What colour was the door of the house?' : 'ما لون باب البيت؟'), [
          'roseColor',
        ]),
      ],
    },
    {
      id: 'dates',
      text: (c) => {
        const d = doer(c, 'bringer');
        return c.lang === 'en' ? `${d.name} brought a box of dates for everyone.` : `${d.v('أحضر', 'أحضرت')} ${d.name} علبة تمر للجميع.`;
      },
      questions: [whoQ('bringer', 'bringer', (c) => (c.lang === 'en' ? 'Who brought the dates?' : 'من أحضر التمر؟'))],
    },
  ],
  extrasOrder: ['door', 'dates', 'stay'],
  inference: {
    id: 'leave',
    prompt: (c) => (c.lang === 'en' ? `At what time did ${c.H} leave?` : `في أي ساعة ${c.h('غادر', 'غادرت')} ${c.H} بيت جد${c.hs}؟`),
    answer: (f) => f.hour + f.stay,
    distractors: (f, rng) => choose(rng, f.hour + f.stay, [f.hour, f.hour + f.stay + 1, f.hour + f.stay - 1], [f.hour + f.stay + 2]),
    show: (_c, v) => hourText(v),
  },
};

export const TEMPLATES: Record<TemplateId, TemplateDef> = { market, trip, school, visit };

// --- order questions ----------------------------------------------------------

export const CONNECTIVES: Record<Lang, { first: string; middle: string[]; last: string }> = {
  en: { first: 'First,', middle: ['Then', 'After that,', 'Later,'], last: 'Finally,' },
  ar: { first: 'أولا،', middle: ['ثم', 'بعد ذلك،', 'لاحقا،'], last: 'وفي النهاية،' },
};

export function connective(lang: Lang, pos: number, count: number): string {
  const k = CONNECTIVES[lang];
  if (pos === 0) return k.first;
  if (count === 2) return k.middle[0];
  if (pos === count - 1) return k.last;
  return k.middle[(pos - 1) % k.middle.length];
}

export type OrderKind = 'first' | 'last' | 'after';

export function orderPrompt(lang: Lang, kind: OrderKind, refLabel: string): string {
  if (lang === 'en') {
    if (kind === 'first') return 'What happened first?';
    if (kind === 'last') return 'What happened last?';
    return `What happened right after this: ${refLabel}?`;
  }
  if (kind === 'first') return 'ماذا حدث أولا؟';
  if (kind === 'last') return 'ماذا حدث في النهاية؟';
  return `ماذا حدث مباشرة بعد: ${refLabel}؟`;
}
