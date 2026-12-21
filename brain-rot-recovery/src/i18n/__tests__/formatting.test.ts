import { makeTranslator } from '..';

/** One numeral style (Western digits) and one calendar (Gregorian) in both languages. */
describe('number and date formatting', () => {
  const at = new Date(2026, 11, 21, 12).getTime();

  it.each(['ar', 'en'] as const)('%s: dates are Gregorian with Western digits', (lang) => {
    const { date, pct, num } = makeTranslator(lang);
    const d = date(at);
    expect(d).toMatch(/21/);
    expect(d).toMatch(/2026/);
    expect(d).not.toMatch(/[\u0660-\u0669\u06F0-\u06F9]/);
    expect(d).not.toMatch(/1448|هـ/);
    expect(pct(0.87)).toBe('87%');
    expect(num(1234.5, 1)).toBe('1234.5');
  });

  it('Arabic copy uses Western digits only', () => {
    const ar = JSON.stringify(require('../ar').ar);
    expect(ar).not.toMatch(/[\u0660-\u0669\u06F0-\u06F9]/);
  });
});
