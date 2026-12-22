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

  it('gives a fraction the general form, in both languages', () => {
    expect(resolvePlural('en', en.common.secondsSpoken, 1.5)).toBe('{count} seconds');
    expect(resolvePlural('en', en.common.secondsSpoken, 0.28)).toBe('{count} seconds');
    expect(resolvePlural('ar', ar.common.secondsSpoken, 1.25)).toBe('{count} ثانية');
    expect(resolvePlural('ar', ar.common.secondsSpoken, 0.4)).toBe('{count} ثانية');
  });

  it('speaks Arabic seconds with their number forms', () => {
    expect(resolvePlural('ar', ar.common.secondsSpoken, 1)).toBe('ثانية واحدة');
    expect(resolvePlural('ar', ar.common.secondsSpoken, 2)).toBe('ثانيتان');
    expect(resolvePlural('ar', ar.common.secondsSpoken, 5)).toBe('{count} ثوانٍ');
    expect(resolvePlural('ar', ar.common.secondsSpoken, 15)).toBe('{count} ثانية');
    expect(resolvePlural('ar', ar.wellness.goalOption, 10)).toBe('{count} دقائق');
    expect(resolvePlural('ar', ar.wellness.goalOption, 20)).toBe('{count} دقيقة');
  });

  it('keeps the Arabic categories', () => {
    expect(resolvePlural('ar', ar.games.plays, 0)).toBe(ar.games.plays.zero);
    expect(resolvePlural('ar', ar.games.plays, 2)).toBe(ar.games.plays.two);
  });
});
