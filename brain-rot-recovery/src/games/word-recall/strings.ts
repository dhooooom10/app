import type { BaseGameStrings } from '../types';

export interface WordRecallStrings extends BaseGameStrings {
  study: string;
  pickSeen: string;
  done: string;
  found: string;
  wrongPicks: string;
  selected: string;
  /**
   * Word bank: categories × words. Both languages use the SAME order, so the
   * engine works with indexes and a round is identical in Arabic and English.
   */
  words: readonly (readonly string[])[];
}

export const strings: { en: WordRecallStrings; ar: WordRecallStrings } = {
  en: {
    name: 'Word Recall',
    tagline: 'Remember a list of words',
    rule: 'Read the words one by one, then pick out exactly the ones you saw.',
    study: 'Remember each word',
    pickSeen: 'Tap every word you saw, then Done',
    done: 'Done',
    found: 'Found {n} of {total}',
    wrongPicks: 'Wrong picks: {n}',
    selected: 'selected',
    words: [
      ['cat', 'dog', 'horse', 'camel', 'lion', 'rabbit', 'elephant', 'monkey', 'bear', 'sheep', 'tiger', 'giraffe'],
      ['apple', 'banana', 'orange', 'grapes', 'lemon', 'mango', 'peach', 'cherry', 'watermelon', 'strawberry', 'pear', 'fig'],
      ['carrot', 'potato', 'tomato', 'onion', 'cucumber', 'lettuce', 'pepper', 'garlic', 'corn', 'peas', 'cabbage', 'eggplant'],
      ['hand', 'foot', 'eye', 'ear', 'nose', 'mouth', 'knee', 'elbow', 'shoulder', 'finger', 'hair', 'tooth'],
      ['shirt', 'dress', 'coat', 'hat', 'shoe', 'sock', 'scarf', 'glove', 'belt', 'jacket', 'trousers', 'boots'],
      ['hammer', 'saw', 'screwdriver', 'wrench', 'drill', 'nail', 'ladder', 'shovel', 'rope', 'scissors', 'ruler', 'brush'],
      ['car', 'bus', 'train', 'plane', 'bicycle', 'boat', 'ship', 'truck', 'submarine', 'helicopter', 'tractor', 'rocket'],
      ['chair', 'table', 'bed', 'sofa', 'lamp', 'door', 'window', 'mirror', 'shelf', 'carpet', 'pillow', 'clock'],
      ['spoon', 'fork', 'knife', 'plate', 'cup', 'pot', 'pan', 'kettle', 'oven', 'fridge', 'bowl', 'bottle'],
      ['tree', 'flower', 'river', 'mountain', 'sea', 'cloud', 'moon', 'star', 'rain', 'rock', 'desert', 'island'],
      ['book', 'pen', 'notebook', 'backpack', 'eraser', 'map', 'envelope', 'stapler', 'glue', 'sharpener', 'chalk', 'calendar'],
    ],
  },
  ar: {
    name: 'تذكر الكلمات',
    tagline: 'تذكر قائمة من الكلمات',
    rule: 'اقرأ الكلمات واحدة تلو الأخرى، ثم اختر الكلمات التي رأيتها فقط.',
    study: 'تذكر كل كلمة',
    pickSeen: 'اضغط كل كلمة رأيتها، ثم «تم»',
    done: 'تم',
    found: 'وجدت {n} من {total}',
    wrongPicks: 'اختيارات خاطئة: {n}',
    selected: 'محددة',
    words: [
      ['قطة', 'كلب', 'حصان', 'جمل', 'أسد', 'أرنب', 'فيل', 'قرد', 'دب', 'خروف', 'نمر', 'زرافة'],
      ['تفاحة', 'موزة', 'برتقالة', 'عنب', 'ليمونة', 'مانجو', 'خوخ', 'كرز', 'بطيخ', 'فراولة', 'كمثرى', 'تين'],
      ['جزر', 'بطاطس', 'طماطم', 'بصل', 'خيار', 'خس', 'فلفل', 'ثوم', 'ذرة', 'بازلاء', 'ملفوف', 'باذنجان'],
      ['يد', 'قدم', 'عين', 'أذن', 'أنف', 'فم', 'ركبة', 'مرفق', 'كتف', 'إصبع', 'شعر', 'سن'],
      ['قميص', 'فستان', 'معطف', 'قبعة', 'حذاء', 'جورب', 'وشاح', 'قفاز', 'حزام', 'سترة', 'بنطال', 'جزمة'],
      ['مطرقة', 'منشار', 'مفك', 'مفتاح ربط', 'مثقاب', 'مسمار', 'سلم', 'مجرفة', 'حبل', 'مقص', 'مسطرة', 'فرشاة'],
      ['سيارة', 'حافلة', 'قطار', 'طائرة', 'دراجة', 'قارب', 'سفينة', 'شاحنة', 'غواصة', 'مروحية', 'جرار', 'صاروخ'],
      ['كرسي', 'طاولة', 'سرير', 'أريكة', 'مصباح', 'باب', 'نافذة', 'مرآة', 'رف', 'سجادة', 'وسادة', 'ساعة'],
      ['ملعقة', 'شوكة', 'سكين', 'صحن', 'كوب', 'قدر', 'مقلاة', 'إبريق', 'فرن', 'ثلاجة', 'وعاء', 'زجاجة'],
      ['شجرة', 'زهرة', 'نهر', 'جبل', 'بحر', 'سحابة', 'قمر', 'نجمة', 'مطر', 'صخرة', 'صحراء', 'جزيرة'],
      ['كتاب', 'قلم', 'دفتر', 'حقيبة', 'ممحاة', 'خريطة', 'ظرف', 'دباسة', 'صمغ', 'مبراة', 'طباشير', 'تقويم'],
    ],
  },
};
