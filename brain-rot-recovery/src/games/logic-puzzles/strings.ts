import type { BaseGameStrings } from '../types';
import type { Attr } from './engine';

interface AttrStrings {
  /** "{a} is taller than {b}." */
  more: string;
  /** "{a} is shorter than {b}." */
  less: string;
  most: string;
  least: string;
  second: string;
  /** "Is {a} taller than {b}?" */
  compare: string;
}

export interface LogicPuzzleStrings extends BaseGameStrings {
  clues: string;
  cantTell: string;
  names: string[];
  attrs: Record<Attr, AttrStrings>;
  exampleClues: [string, string];
  exampleAnswer: string;
}

export const strings: { en: LogicPuzzleStrings; ar: LogicPuzzleStrings } = {
  en: {
    name: 'Logic Puzzles',
    tagline: 'Put the clues together',
    rule: 'Read the clues, link them together and answer the question.',
    clues: 'Clues',
    cantTell: 'Can’t tell',
    names: ['Sara', 'Ali', 'Lina', 'Omar', 'Nora', 'Adam', 'Maya', 'Yusuf', 'Hana', 'Sam'],
    attrs: {
      height: {
        more: '{a} is taller than {b}.',
        less: '{a} is shorter than {b}.',
        most: 'Who is the tallest?',
        least: 'Who is the shortest?',
        second: 'Who is the second tallest?',
        compare: 'Is {a} taller than {b}?',
      },
      age: {
        more: '{a} is older than {b}.',
        less: '{a} is younger than {b}.',
        most: 'Who is the oldest?',
        least: 'Who is the youngest?',
        second: 'Who is the second oldest?',
        compare: 'Is {a} older than {b}?',
      },
      speed: {
        more: '{a} runs faster than {b}.',
        less: '{a} runs slower than {b}.',
        most: 'Who is the fastest?',
        least: 'Who is the slowest?',
        second: 'Who is the second fastest?',
        compare: 'Is {a} faster than {b}?',
      },
      books: {
        more: '{a} has more books than {b}.',
        less: '{a} has fewer books than {b}.',
        most: 'Who has the most books?',
        least: 'Who has the fewest books?',
        second: 'Who has the second most books?',
        compare: 'Does {a} have more books than {b}?',
      },
    },
    exampleClues: ['Sara is taller than Ali.', 'Ali is taller than Lina.'],
    exampleAnswer: 'Tallest: Sara',
  },
  ar: {
    name: 'ألغاز منطقية',
    tagline: 'اربط المعطيات معاً',
    rule: 'اقرأ المعطيات واربطها ببعضها ثم أجب عن السؤال.',
    clues: 'المعطيات',
    cantTell: 'لا يمكن الجزم',
    names: ['سارة', 'علي', 'ليلى', 'عمر', 'نورة', 'خالد', 'ريم', 'يوسف', 'هند', 'فهد'],
    attrs: {
      height: {
        more: '{a} أطول من {b}.',
        less: '{a} أقصر من {b}.',
        most: 'من الأطول؟',
        least: 'من الأقصر؟',
        second: 'من ثاني أطولهم؟',
        compare: 'هل {a} أطول من {b}؟',
      },
      age: {
        more: '{a} أكبر سناً من {b}.',
        less: '{a} أصغر سناً من {b}.',
        most: 'من الأكبر سناً؟',
        least: 'من الأصغر سناً؟',
        second: 'من ثاني أكبرهم سناً؟',
        compare: 'هل {a} أكبر سناً من {b}؟',
      },
      speed: {
        more: '{a} أسرع من {b} في الجري.',
        less: '{a} أبطأ من {b} في الجري.',
        most: 'من الأسرع؟',
        least: 'من الأبطأ؟',
        second: 'من ثاني أسرعهم؟',
        compare: 'هل {a} أسرع من {b}؟',
      },
      books: {
        more: 'كتب {a} أكثر من كتب {b}.',
        less: 'كتب {a} أقل من كتب {b}.',
        most: 'من يملك أكثر الكتب؟',
        least: 'من يملك أقل الكتب؟',
        second: 'من صاحب ثاني أكبر عدد من الكتب؟',
        compare: 'هل كتب {a} أكثر من كتب {b}؟',
      },
    },
    exampleClues: ['سارة أطول من علي.', 'علي أطول من ليلى.'],
    exampleAnswer: 'الأطول: سارة',
  },
};

export const fill = (tpl: string, vars: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
