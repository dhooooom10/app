import { HEADLINES } from '@/content/messages';
import { registeredGames } from '@/games/registry';
import { ar } from '@/i18n/ar';
import { contentWidth } from '@/ui';
import { SHAPED, SHAPED_WEIGHTS } from '@/ui/advance.generated';
import { FIT_SAFETY, joinLastWordsIfFits, lettersEm, sizeForColumn } from '@/ui/fit';

/**
 * Round 15 (P2-3): Arabic was measured with the widest form of every letter, 1.3x to 1.9x its real width, so three
 * Arabic Today headlines lost their joined last words at the default size and Arabic titles shrank when they fit.
 * Fitted Arabic words now use their HarfBuzz-shaped widths; other Arabic words use their letters' positional forms.
 */
const words = (texts: string[]) => texts.flatMap((t) => t.split(/[\s\u00A0]+/)).filter((w) => /[\u0600-\u06FF]/.test(w));

describe('Arabic widths', () => {
  it('has the shaped width of every word in the Arabic headlines, game names and skill names', () => {
    const fitted = words([
      ...Object.values(HEADLINES).flatMap((l) => l.ar),
      ...registeredGames().map((g) => g.strings.ar.name),
      ...(['focus', 'memory', 'logic', 'speed', 'deep'] as const).map((k) => ar.skills[k]),
      ...Object.values(ar.skillsShort),
    ]);
    // If this fails, Arabic copy changed: run python3 scripts/advance-widths.py.
    expect(fitted.filter((w) => !SHAPED[w] || SHAPED[w].length !== SHAPED_WEIGHTS.length)).toEqual([]);
  });

  it('estimates a word from its letters never narrower than shaped, and within 25% of it', () => {
    const tooNarrow: string[] = [];
    const tooWide: string[] = [];
    SHAPED_WEIGHTS.forEach((weight, w) => {
      for (const [word, shaped] of Object.entries(SHAPED)) {
        const est = lettersEm(word, weight) * FIT_SAFETY;
        if (est < shaped[w]) tooNarrow.push(`${word} ${weight}`);
        if (est > shaped[w] * 1.25) tooWide.push(`${word} ${weight}`);
      }
    });
    expect(tooNarrow).toEqual([]);
    // Words ending in a ligature («في», «إلى», «التالي») shape narrower than their letters: a few, and all in SHAPED.
    expect(tooWide.length).toBeLessThan(Object.keys(SHAPED).length * SHAPED_WEIGHTS.length * 0.03);
  });

  it('keeps the last two words of an Arabic headline together at the default size when they fit (360 px)', () => {
    const column = contentWidth(360) - 108 - 24;
    for (const h of ['خطوة صغيرة اليوم.', 'ابدأ من حيث تشعر بالراحة.', 'أنجزت تدريب اليوم.']) {
      expect(joinLastWordsIfFits(h, 26, column, 'bold')).toContain('\u00A0');
    }
  });

  it('does not shrink Arabic game names that fit at 2x (360 px, glyph above the name)', () => {
    const column = contentWidth(360) - 32;
    for (const name of ['تحدي المشتتات', 'ذاكرة التسلسل', 'الانتباه الانتقائي']) expect(sizeForColumn(name, 52, column, 'bold')).toBe(52);
  });
});
