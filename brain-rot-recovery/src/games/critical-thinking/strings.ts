import type { BaseGameStrings } from '../types';
import type { Context, QKind, SKind } from './engine';

interface ContextStrings {
  title: string;
  entity: string;
  entities: string;
  names: [string, string, string];
  metric: string;
  /** Column headers. */
  cols: [string, string, string, string];
  /** Column names inside a sentence ("on Monday", "in round 2"). */
  inCols: [string, string, string, string];
  per: string;
  /** Statements the table cannot settle (placeholders {E1}, {E2}, {in}). */
  unknown: [string, string];
}

export interface CriticalThinkingStrings extends BaseGameStrings {
  cantTell: string;
  statementPrompt: string;
  contexts: Record<Context, ContextStrings>;
  q: Record<Exclude<QKind, 'statement' | 'pct'> | 'pctUp' | 'pctDown', string>;
  st: Record<Exclude<SKind, 'unknown'>, string>;
  exampleQ: string;
}

export const strings: { en: CriticalThinkingStrings; ar: CriticalThinkingStrings } = {
  en: {
    name: 'Critical Thinking',
    tagline: 'Read the data, then decide',
    rule: 'Study the table and answer using only what it shows.',
    cantTell: 'Can’t tell',
    statementPrompt: 'True, false, or can’t you tell from the table?',
    contexts: {
      shops: {
        title: 'Items sold by each shop',
        entity: 'shop',
        entities: 'shops',
        names: ['Shop\u00A0A', 'Shop\u00A0B', 'Shop\u00A0C'],
        metric: 'items sold',
        cols: ['Sun', 'Mon', 'Tue', 'Wed'],
        inCols: ['on Sunday', 'on Monday', 'on Tuesday', 'on Wednesday'],
        per: 'per day',
        unknown: ['{E1} had more customers than {E2} {in}.', '{E1} charges higher prices than {E2}.'],
      },
      teams: {
        title: 'Points scored by each team',
        entity: 'team',
        entities: 'teams',
        names: ['Team\u00A0A', 'Team\u00A0B', 'Team\u00A0C'],
        metric: 'points',
        cols: ['Round\u00A01', 'Round\u00A02', 'Round\u00A03', 'Round\u00A04'],
        inCols: ['in round 1', 'in round 2', 'in round 3', 'in round 4'],
        per: 'per round',
        unknown: ['{E1} has more players than {E2}.', '{E1} trained more hours than {E2} this season.'],
      },
      classes: {
        title: 'Books read by each class',
        entity: 'class',
        entities: 'classes',
        names: ['Class\u00A0A', 'Class\u00A0B', 'Class\u00A0C'],
        metric: 'books read',
        cols: ['Jan', 'Feb', 'Mar', 'Apr'],
        inCols: ['in January', 'in February', 'in March', 'in April'],
        per: 'per month',
        unknown: ['{E1} has more students than {E2}.', 'The books {E1} read {in} were longer than the ones {E2} read.'],
      },
      cafes: {
        title: 'Cups sold by each café',
        entity: 'café',
        entities: 'cafés',
        names: ['Café\u00A0A', 'Café\u00A0B', 'Café\u00A0C'],
        metric: 'cups sold',
        cols: ['Week\u00A01', 'Week\u00A02', 'Week\u00A03', 'Week\u00A04'],
        inCols: ['in week 1', 'in week 2', 'in week 3', 'in week 4'],
        per: 'per week',
        unknown: ['{E1} has more staff than {E2}.', 'A cup at {E1} costs more than at {E2}.'],
      },
    },
    q: {
      maxIn: 'Which {entity} had the most {metric} {in}?',
      minIn: 'Which {entity} had the fewest {metric} {in}?',
      bestCol: 'When did {E} have the most {metric}?',
      increase: 'Which {entity} grew the most from {from} to {to}?',
      maxTotal: 'Which {entity} had the most {metric} in total?',
      colTotal: 'When did all {entities} together have the most {metric}?',
      totalOf: 'What is the total for {E}?',
      avgOf: 'What is the average for {E} {per}?',
      pctUp: 'By what percent did {E} go up from {from} to {to}?',
      pctDown: 'By what percent did {E} go down from {from} to {to}?',
      ratio: 'How many times as much as {E2} did {E1} have {in}?',
    },
    st: {
      more: '{E1} had more {metric} than {E2} {in}.',
      less: '{E1} had fewer {metric} than {E2} {in}.',
      bestAt: '{E} had its best result {in}.',
      rising: '{E} went up every time.',
      totalMore: '{E1} had more {metric} in total than {E2}.',
      and: '{E1} had a bigger total than {E2}, and also more {in}.',
      half: '{E1} had exactly half as much as {E2} {in}.',
      pctClaim: '{E} went up by {p}% from {from} to {to}.',
      future: 'Next time, {E1} will beat {E2}.',
    },
    exampleQ: 'Most on Monday?',
  },
  ar: {
    name: 'التفكير النقدي',
    tagline: 'اقرأ البيانات ثم قرر',
    rule: 'ادرس الجدول وأجب بالاعتماد على ما يظهره فقط.',
    cantTell: 'لا يمكن الجزم',
    statementPrompt: 'هل العبارة صحيحة أم خاطئة، أم لا يمكن الجزم من الجدول؟',
    contexts: {
      shops: {
        title: 'القطع التي باعها كل متجر',
        entity: 'متجر',
        entities: 'المتاجر',
        names: ['متجر\u00A0أ', 'متجر\u00A0ب', 'متجر\u00A0ج'],
        metric: 'القطع المباعة',
        cols: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء'],
        inCols: ['يوم الأحد', 'يوم الاثنين', 'يوم الثلاثاء', 'يوم الأربعاء'],
        per: 'في اليوم الواحد',
        unknown: ['كان زبائن {E1} أكثر من زبائن {E2} {in}.', 'أسعار {E1} أعلى من أسعار {E2}.'],
      },
      teams: {
        title: 'النقاط التي سجلها كل فريق',
        entity: 'فريق',
        entities: 'الفرق',
        names: ['فريق\u00A0أ', 'فريق\u00A0ب', 'فريق\u00A0ج'],
        metric: 'النقاط',
        cols: ['جولة\u00A01', 'جولة\u00A02', 'جولة\u00A03', 'جولة\u00A04'],
        inCols: ['في الجولة 1', 'في الجولة 2', 'في الجولة 3', 'في الجولة 4'],
        per: 'في الجولة الواحدة',
        unknown: ['عدد لاعبي {E1} أكبر من عدد لاعبي {E2}.', 'تدرب {E1} ساعات أكثر من {E2} هذا الموسم.'],
      },
      classes: {
        title: 'الكتب التي قرأها كل فصل',
        entity: 'فصل',
        entities: 'الفصول',
        names: ['فصل\u00A0أ', 'فصل\u00A0ب', 'فصل\u00A0ج'],
        metric: 'الكتب المقروءة',
        cols: ['يناير', 'فبراير', 'مارس', 'أبريل'],
        inCols: ['في يناير', 'في فبراير', 'في مارس', 'في أبريل'],
        per: 'في الشهر الواحد',
        unknown: ['عدد طلاب {E1} أكبر من عدد طلاب {E2}.', 'الكتب التي قرأها {E1} {in} أطول من كتب {E2}.'],
      },
      cafes: {
        title: 'الأكواب التي باعها كل مقهى',
        entity: 'مقهى',
        entities: 'المقاهي',
        names: ['مقهى\u00A0أ', 'مقهى\u00A0ب', 'مقهى\u00A0ج'],
        metric: 'الأكواب المباعة',
        cols: ['أسبوع\u00A01', 'أسبوع\u00A02', 'أسبوع\u00A03', 'أسبوع\u00A04'],
        inCols: ['في الأسبوع 1', 'في الأسبوع 2', 'في الأسبوع 3', 'في الأسبوع 4'],
        per: 'في الأسبوع الواحد',
        unknown: ['عدد موظفي {E1} أكبر من عدد موظفي {E2}.', 'سعر الكوب في {E1} أعلى منه في {E2}.'],
      },
    },
    q: {
      maxIn: 'أي {entity} سجل أكبر عدد من {metric} {in}؟',
      minIn: 'أي {entity} سجل أقل عدد من {metric} {in}؟',
      bestCol: 'متى سجل {E} أكبر عدد من {metric}؟',
      increase: 'أي {entity} حقق أكبر زيادة من {from} إلى {to}؟',
      maxTotal: 'أي {entity} كان مجموعه هو الأكبر؟',
      colTotal: 'متى كان مجموع كل {entities} هو الأكبر؟',
      totalOf: 'كم مجموع {E} الكلي؟',
      avgOf: 'كم متوسط {E} {per}؟',
      pctUp: 'بأي نسبة ارتفعت أرقام {E} من {from} إلى {to}؟',
      pctDown: 'بأي نسبة انخفضت أرقام {E} من {from} إلى {to}؟',
      ratio: 'كم ضعفاً كان رقم {E1} مقارنة برقم {E2} {in}؟',
    },
    st: {
      more: 'سجل {E1} أكثر من {E2} {in}.',
      less: 'سجل {E1} أقل من {E2} {in}.',
      bestAt: 'كانت أعلى أرقام {E} {in}.',
      rising: 'ارتفعت أرقام {E} في كل مرة.',
      totalMore: 'مجموع {E1} أكبر من مجموع {E2}.',
      and: 'مجموع {E1} أكبر من مجموع {E2}، كما سجل أكثر منه {in}.',
      half: 'سجل {E1} نصف ما سجله {E2} تماماً {in}.',
      pctClaim: 'ارتفعت أرقام {E} بنسبة {p}% من {from} إلى {to}.',
      future: 'في المرة القادمة سيتفوق {E1} على {E2}.',
    },
    exampleQ: 'الأكثر يوم الاثنين؟',
  },
};
