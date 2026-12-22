import { describeFace, faceStyles } from './faces';
import { makeDeck, paramsFor } from './engine';

describe('memory card faces', () => {
  it('gives every pair a look no other pair has, at every level, for many decks', () => {
    for (let level = 1; level <= 10; level++) {
      for (let seed = 1; seed <= 300; seed++) {
        const deck = makeDeck(paramsFor(level, false, 1), seed);
        const styles = faceStyles(deck);
        const looks = new Map<number, string>();
        for (const card of deck) looks.set(card.pair, `${card.item.shape}-${styles[card.pair]}`);
        expect(new Set(looks.values()).size).toBe(looks.size);
      }
    }
  });

  it('draws a shape solid the first time, then outlined, then outlined with a dot', () => {
    const card = (pair: number, shape: 'circle' | 'square') => ({ pair, item: { shape, color: 'red' as const } });
    const deck = [card(0, 'circle'), card(1, 'square'), card(2, 'circle'), card(3, 'circle'), card(0, 'circle')];
    expect(faceStyles(deck)).toEqual(['solid', 'solid', 'outline', 'dot']);
  });

  it('describes the face a player sees, with Arabic agreement', () => {
    expect(describeFace('en', 'circle', 'outline')).toBe('outlined circle');
    expect(describeFace('ar', 'circle', 'outline')).toBe('دائرة مفرغة');
    expect(describeFace('ar', 'square', 'dot')).toBe('مربع مفرغ بنقطة');
    expect(describeFace('ar', 'star', 'solid')).toBe('نجمة');
  });
});
