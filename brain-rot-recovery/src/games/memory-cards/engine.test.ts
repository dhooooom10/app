import { createRng } from '@/core/rng';

import { accuracyFor, closeOpen, flip, makeDeck, newBoard, pairsFound, paramsFor } from './engine';
import { ALL_ITEMS, describeItem, distinctItems, itemKey } from '../kit/items';

describe('memory-cards engine', () => {
  it('scales pairs with level and previews only at the start', () => {
    expect(paramsFor(1, false, 1).pairs).toBe(3);
    expect(paramsFor(10, false, 1).pairs).toBe(12);
    expect(paramsFor(10, true, 1).pairs).toBe(6);
    expect(paramsFor(1, false, 1).previewMs).toBe(2000);
    expect(paramsFor(3, false, 1).previewMs).toBeNull();
    expect(paramsFor(2, false, 1.5).previewMs).toBe(3000);
    expect(paramsFor(5, false, 1.5).mismatchMs).toBe(1050);
    for (let l = 1; l <= 10; l++) expect(paramsFor(l, false, 1).cols).toBeLessThanOrEqual(4);
  });

  it('builds a reproducible deck of exact pairs with distinct faces', () => {
    const p = paramsFor(10, false, 1);
    const deck = makeDeck(p, 7);
    expect(makeDeck(p, 7)).toEqual(deck);
    expect(deck).toHaveLength(24);
    const faces = new Map<number, string>();
    for (const card of deck) {
      const k = itemKey(card.item);
      if (faces.has(card.pair)) expect(faces.get(card.pair)).toBe(k);
      faces.set(card.pair, k);
    }
    expect(new Set(faces.values()).size).toBe(12);
  });

  it('flips, matches, misses and counts turns', () => {
    const p = paramsFor(1, false, 1);
    const deck = makeDeck(p, 3);
    let b = newBoard(deck.length);
    const a = 0;
    const mate = deck.findIndex((c, i) => i !== a && c.pair === deck[a].pair);
    const other = deck.findIndex((c) => c.pair !== deck[a].pair);

    let r = flip(deck, b, a);
    expect(r.result).toBe('first');
    expect(flip(deck, r.board, a).result).toBe('ignored');
    r = flip(deck, r.board, other);
    expect(r.result).toBe('miss');
    expect(flip(deck, r.board, mate).result).toBe('ignored'); // two already open
    b = closeOpen(r.board);
    r = flip(deck, b, a);
    r = flip(deck, r.board, mate);
    expect(r.result).toBe('match');
    expect(pairsFound(r.board)).toBe(1);
    expect(r.board.moves).toBe(2);
    expect(r.board.flips).toBe(4);
    expect(flip(deck, r.board, a).result).toBe('ignored');
  });

  it('rates efficiency, not luck alone', () => {
    expect(accuracyFor(6, 6)).toBe(1);
    expect(accuracyFor(6, 9)).toBe(1);
    expect(accuracyFor(6, 16)).toBeCloseTo(0.6);
    expect(accuracyFor(6, 0)).toBe(0);
  });

  it('picks easy-to-tell-apart items and names them in both languages', () => {
    const items = distinctItems(createRng(1), 8);
    expect(new Set(items.map((i) => i.shape)).size).toBe(8);
    expect(new Set(items.map((i) => i.color)).size).toBe(8);
    const excluded = distinctItems(createRng(2), 5, items);
    for (const it of excluded) expect(items.map(itemKey)).not.toContain(itemKey(it));
    expect(distinctItems(createRng(3), 80)).toHaveLength(ALL_ITEMS.length);
    expect(describeItem('en', { shape: 'circle', color: 'red' })).toBe('red circle');
    expect(describeItem('ar', { shape: 'circle', color: 'red' })).toBe('دائرة حمراء');
    expect(describeItem('ar', { shape: 'square', color: 'red' })).toBe('مربع أحمر');
  });
});
