import type { BaseGameStrings } from '../types';

export interface QuickDecisionsStrings extends BaseGameStrings {
  question: string;
  /** {n} */
  isEven: string;
  isOdd: string;
  /** {item} is {category} */
  categoryStatement: string;
  /** {n} = sides */
  shapeSides: string;
  /** Items by category, same order in both languages. */
  items: readonly (readonly string[])[];
  /** Category names as used in the sentence. */
  categories: readonly string[];
}

export const strings: { en: QuickDecisionsStrings; ar: QuickDecisionsStrings } = {
  en: {
    name: 'Quick Decisions',
    tagline: 'True or false — decide fast',
    rule: 'Read each statement and tap True or False before time runs out.',
    question: 'True or false?',
    isEven: '{n} is an even number',
    isOdd: '{n} is an odd number',
    categoryStatement: '{item} is {category}',
    shapeSides: 'This shape has {n} sides',
    items: [
      ['A lemon', 'An apple', 'A banana', 'A peach', 'A cherry', 'A mango'],
      ['A lion', 'A horse', 'A camel', 'A rabbit', 'An elephant', 'A tiger'],
      ['A train', 'A bus', 'A plane', 'A ship', 'A bicycle', 'A truck'],
      ['A carrot', 'An onion', 'A potato', 'A cabbage', 'A radish', 'A turnip'],
      ['A hammer', 'A saw', 'A screwdriver', 'A wrench', 'A drill', 'A shovel'],
    ],
    categories: ['a fruit', 'an animal', 'a vehicle', 'a vegetable', 'a tool'],
  },
  ar: {
    name: 'قرارات سريعة',
    tagline: 'صح أم خطأ؟ قرر بسرعة',
    rule: 'اقرأ كل عبارة واضغط «صح» أو «خطأ» قبل انتهاء الوقت.',
    question: 'صح أم خطأ؟',
    isEven: '{n} عدد زوجي',
    isOdd: '{n} عدد فردي',
    categoryStatement: '{item} من {category}',
    shapeSides: 'لهذا الشكل {n} أضلاع',
    items: [
      ['الليمون', 'التفاح', 'الموز', 'الخوخ', 'الكرز', 'المانجو'],
      ['الأسد', 'الحصان', 'الجمل', 'الأرنب', 'الفيل', 'النمر'],
      ['القطار', 'الحافلة', 'الطائرة', 'السفينة', 'الدراجة', 'الشاحنة'],
      ['الجزر', 'البصل', 'البطاطس', 'الملفوف', 'الفجل', 'اللفت'],
      ['المطرقة', 'المنشار', 'المفك', 'مفتاح الربط', 'المثقاب', 'المجرفة'],
    ],
    categories: ['الفواكه', 'الحيوانات', 'وسائل النقل', 'الخضروات', 'الأدوات'],
  },
};
