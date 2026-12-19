import type { BaseGameStrings } from '../types';

export interface MemoryCardsStrings extends BaseGameStrings {
  findPairs: string;
  /** {n} = card number */
  cardHidden: string;
  /** {n} = card number, {item} = what is on it */
  cardShown: string;
  pairsFound: string;
}

export const strings: { en: MemoryCardsStrings; ar: MemoryCardsStrings } = {
  en: {
    name: 'Memory Cards',
    tagline: 'Find the matching pairs',
    rule: 'Flip two cards at a time and find every matching pair in as few turns as you can.',
    findPairs: 'Find the matching pairs',
    cardHidden: 'Card {n}, face down',
    cardShown: 'Card {n}: {item}',
    pairsFound: 'Pairs: {n} / {total}',
  },
  ar: {
    name: 'بطاقات الذاكرة',
    tagline: 'اعثر على الأزواج المتطابقة',
    rule: 'اقلب بطاقتين في كل مرة، واعثر على كل الأزواج المتطابقة بأقل عدد من المحاولات.',
    findPairs: 'اعثر على الأزواج المتطابقة',
    cardHidden: 'البطاقة {n}، مقلوبة',
    cardShown: 'البطاقة {n}: {item}',
    pairsFound: 'الأزواج: {n} / {total}',
  },
};
