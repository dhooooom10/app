import appJson from '../../../app.json';
import storeListing from '../../../release/store/listing.json';
import { TAGLINE } from '@/constants/brand';
import { ar } from '@/i18n/ar';
import { en } from '@/i18n/en';

import { aboutPage } from '../about';
import { helpPage } from '../help';
import { HEADLINES } from '../messages';
import { privacyPolicy } from '../privacy';

/**
 * Release guard for a mental-health-adjacent app: no user-facing text may claim to treat,
 * cure or diagnose anything, promise IQ gains, cite "proven" science or quote improvement
 * percentages. Disclaimers ("not a medical, diagnostic or treatment tool") are allowed, so
 * the patterns below target positive claims and condition names, not the word "treatment".
 */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

const ALL = [en, ar, aboutPage, helpPage, privacyPolicy, HEADLINES, TAGLINE, appJson.expo.description, storeListing].flatMap(strings);

const BANNED: RegExp[] = [
  // English
  /\bcures?\b/i,
  /\bheals?\b/i,
  // "does not diagnose or treat" is the disclaimer; any other "treat(s)" is a claim.
  /(?<!(not|or|nor) )\btreats?\b/i,
  /\btherap(y|eutic)\b/i,
  /\bIQ\b/,
  /\bintelligence (boost|gain)/i,
  /\b(scientifically|clinically) (proven|tested|validated)\b/i,
  /\bproven to\b/i,
  /\b(anxiety|depression|adhd|dementia|alzheimer)/i,
  /\bbrain (damage|disease|disorder)/i,
  /\b\d+\s?% (better|more|improvement|smarter|sharper|faster)/i,
  // Arabic
  /يشفي|شفاء/,
  /علاج (القلق|الاكتئاب|الإدمان)/,
  /القلق|الاكتئاب|فرط الحركة|الزهايمر|الخرف/,
  /معدل الذكاء|نسبة الذكاء|يرفع ذكاء|يزيد ذكاء/,
  /(ثبت|مثبت|مُثبت) علمي/,
  /\d+\s?[%٪] (أفضل|أكثر|تحسن)/,
];

describe('user-facing copy makes no health or efficacy claims', () => {
  it('collects a meaningful amount of copy', () => {
    expect(ALL.length).toBeGreaterThan(500);
  });

  it.each(BANNED.map((r) => [r.source, r] as const))('no match for /%s/', (_src, pattern) => {
    const hits = ALL.filter((s) => pattern.test(s));
    expect(hits).toEqual([]);
  });

  it('keeps the disclaimer in both languages', () => {
    expect(en.common.disclaimer).toMatch(/not a medical, diagnostic or treatment tool/i);
    expect(ar.common.disclaimer).toMatch(/ليست أداة طبية أو تشخيصية أو علاجية/);
  });
});

describe('Need help? page', () => {
  it('has the same sections in Arabic and English, urgent guidance first', () => {
    expect(helpPage.ar).toHaveLength(helpPage.en.length);
    expect(helpPage.en[0].body.join(' ')).toMatch(/emergency number/);
    expect(helpPage.ar[0].body.join(' ')).toMatch(/رقم الطوارئ/);
  });

  it('contains no phone numbers or other figures (real contacts only when verified)', () => {
    for (const s of strings(helpPage)) expect(s).not.toMatch(/[0-9٠-٩]/);
  });
});
