import { ar } from '../ar';
import { resolvePlural } from '../core';
import { en } from '../en';

describe('plural forms', () => {
  it('uses a written zero form in English when there is one', () => {
    expect(resolvePlural('en', en.games.plays, 0)).toBe('Not played yet');
    expect(resolvePlural('en', en.games.plays, 1)).toBe('Played once');
    expect(resolvePlural('en', en.games.plays, 3)).toBe('Played {count} times');
  });

  it('falls back to the plural category when a string has no zero form', () => {
    expect(resolvePlural('en', { one: '{count} min', other: '{count} min' }, 0)).toBe('{count} min');
  });

  it('keeps the Arabic categories', () => {
    expect(resolvePlural('ar', ar.games.plays, 0)).toBe(ar.games.plays.zero);
    expect(resolvePlural('ar', ar.games.plays, 2)).toBe(ar.games.plays.two);
  });
});
