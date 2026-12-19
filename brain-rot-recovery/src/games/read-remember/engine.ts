import { createRng } from '@/core/rng';

import {
  connective,
  makeCtx,
  NAMES,
  orderPrompt,
  TEMPLATE_IDS,
  TEMPLATES,
  type Facts,
  type Lang,
  type OrderKind,
  type QDef,
} from './stories';

export type { Lang } from './stories';

export interface Params {
  sentences: 3 | 5 | 7 | 9;
  questions: number;
  /** Ask one "what happened first / last / right after" question. */
  order: boolean;
  /** Ask one question that combines two facts (e.g. start time + duration). */
  inference: boolean;
}

export type QuestionKind = 'detail' | 'order' | 'inference';

export interface Question {
  id: string;
  kind: QuestionKind;
  prompt: string;
  options: string[];
  answer: number;
}

export interface Story {
  facts: Facts;
  sentences: string[];
  questions: Question[];
}

export function paramsFor(level: number, short: boolean, _timeScale: number): Params {
  const L = Math.max(1, Math.min(10, Math.round(level)));
  let sentences: Params['sentences'] = L <= 2 ? 3 : L <= 5 ? 5 : L <= 8 ? 7 : 9;
  let questions = L <= 3 ? 3 : L <= 7 ? 4 : 5;
  if (short) {
    sentences = Math.max(3, sentences - 2) as Params['sentences'];
    questions = Math.max(3, questions - 1);
  }
  // Order needs ≥ 3 events and inference needs the "stay" sentence: both need ≥ 5 sentences.
  return { sentences, questions, order: L >= 5 && sentences >= 5, inference: L >= 8 && sentences >= 5 };
}

const EVENTS_FOR: Record<Params['sentences'], number> = { 3: 2, 5: 3, 7: 4, 9: 5 };

export function makeFacts(seed: number): Facts {
  const rng = createRng(seed);
  const template = rng.pick(TEMPLATE_IDS);
  const def = TEMPLATES[template];
  const [hero, friend, third] = rng.sample(
    NAMES.map((_, i) => i),
    3,
  );
  return {
    template,
    hero,
    friend,
    third,
    day: rng.int(0, 6),
    hour: rng.int(def.hours[0], def.hours[1]),
    stay: rng.int(def.stays[0], def.stays[1]),
    events: rng.shuffle(def.events.map((e) => e.id)),
    v: def.slots(rng),
  };
}

/** Renders a story and its questions. Same facts + seed → same story and questions in both languages. */
export function buildStory(facts: Facts, p: Params, seed: number, lang: Lang): Story {
  const def = TEMPLATES[facts.template];
  const rng = createRng(seed).fork(7);
  const ctx = makeCtx(facts, lang);
  const k = EVENTS_FOR[p.sentences];
  const nExtras = p.sentences - 1 - k;
  const events = facts.events.slice(0, k).map((id) => def.events.find((e) => e.id === id)!);
  const extras = def.extras
    .slice(0, nExtras)
    .sort((a, b) => def.extrasOrder.indexOf(a.id) - def.extrasOrder.indexOf(b.id));

  const sentences = [
    def.intro.text(ctx, ''),
    ...events.map((e, i) => e.text(ctx, connective(lang, i, k))),
    ...extras.map((e) => e.text(ctx, '')),
  ];

  const toQuestion = (q: QDef, kind: QuestionKind): Question => {
    const answer = q.answer(facts);
    const values = rng.shuffle([answer, ...q.distractors(facts, rng)]);
    return { id: q.id, kind, prompt: q.prompt(ctx), options: values.map((v) => q.show(ctx, v)), answer: values.indexOf(answer) };
  };

  // Detail questions: spread across sentences (one per sentence first), then in story order.
  const nDetail = p.questions - (p.order ? 1 : 0) - (p.inference ? 1 : 0);
  const groups = [def.intro, ...events, ...extras].map((s, idx) => ({ idx, qs: rng.shuffle(s.questions) }));
  const visit = rng.shuffle(groups);
  const picked: { idx: number; q: QDef }[] = [];
  for (let round = 0; picked.length < nDetail && round < 4; round++) {
    for (const g of visit) {
      if (picked.length >= nDetail) break;
      if (g.qs[round]) picked.push({ idx: g.idx, q: g.qs[round] });
    }
  }
  picked.sort((a, b) => a.idx - b.idx);
  const questions = picked.map(({ q }) => toQuestion(q, 'detail'));

  if (p.order) {
    const kind = rng.pick<OrderKind>(['first', 'last', 'after']);
    const ref = rng.int(0, k - 2);
    const correct = kind === 'first' ? 0 : kind === 'last' ? k - 1 : ref + 1;
    const others = events.map((_, i) => i).filter((i) => i !== correct && !(kind === 'after' && i === ref));
    const outside = def.events.filter((e) => !events.includes(e));
    const pool = [...rng.shuffle(others).map((i) => events[i]), ...rng.shuffle(outside)].slice(0, 3);
    const opts = rng.shuffle([events[correct], ...pool]);
    questions.push({
      id: `order-${kind}`,
      kind: 'order',
      prompt: orderPrompt(lang, kind, events[ref].label!(ctx)),
      options: opts.map((e) => e.label!(ctx)),
      answer: opts.indexOf(events[correct]),
    });
  }
  if (p.inference) questions.push(toQuestion(def.inference, 'inference'));

  return { facts, sentences, questions };
}

export function makeStory(p: Params, seed: number, lang: Lang): Story {
  return buildStory(makeFacts(seed), p, seed, lang);
}
