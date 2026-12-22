import { HEADLINES, headlineFor, noWidow } from '../messages';

describe('Today headline', () => {
  it('never leaves one word alone on the last line', () => {
    expect(noWidow('خطوة صغيرة اليوم.')).toBe('خطوة صغيرة\u00A0اليوم.');
    expect(noWidow('One small step today.')).toBe('One small step\u00A0today.');
    expect(noWidow('Your pace.')).toBe('Your pace.');
  });

  it('applies it to every headline it serves', () => {
    for (const state of Object.keys(HEADLINES) as (keyof typeof HEADLINES)[]) {
      for (const lang of ['en', 'ar'] as const) {
        for (let d = 1; d <= 28; d++) {
          const line = headlineFor(`2026-02-${String(d).padStart(2, '0')}`, state, lang);
          if (line.split(/[ \u00A0]/).length >= 3) expect(line).toMatch(/\u00A0\S+$/);
        }
      }
    }
  });
});
