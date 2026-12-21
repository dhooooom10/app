import listing from '../../release/store/listing.json';
import { CATALOG } from '@/core/catalog';
import { SKILLS } from '@/core/types';

/**
 * Store listing text (release/store/listing.json) against the App Store Connect and
 * Play Console field limits, and against what the app really contains. The no-claims
 * rule for the same text lives in src/content/__tests__/claims.test.ts.
 */
type Lang = 'ar' | 'en';
const LANGS: Lang[] = ['ar', 'en'];
const GAME_COUNT = Object.keys(CATALOG).length;
const chars = (s: string) => [...s].length;
const description = (lang: Lang) => listing[lang].description.join('\n');
// The store screenshots, by file name, in order (release/store/capture-store.js).
const SHOTS = ['01-today', '02-game-playing', '03-game-result', '04-games', '05-progress', '06-wellness', '07-achievements'];

// Apple: name, subtitle, promotional text, keywords, description, what's new.
// Google: title, short description, full description, release notes.
const LIMITS = { name: 30, subtitle: 30, promotionalText: 170, keywords: 100, shortDescription: 80, description: 4000, whatsNew: 500 } as const;

describe.each(LANGS)('store listing (%s)', (lang) => {
  const l = listing[lang];

  it.each(Object.entries(LIMITS))('%s fits its limit of %i characters', (field, max) => {
    const value = field === 'description' ? description(lang) : (l[field as keyof typeof l] as string);
    expect(value.trim().length).toBeGreaterThan(0);
    expect(chars(value)).toBeLessThanOrEqual(max);
  });

  it('starts with the brand name the app shows under its icon', () => {
    expect(l.name.startsWith('MIND RESET')).toBe(true);
  });

  it('states the real number of games and skills', () => {
    const text = [description(lang), l.promotionalText, l.whatsNew, ...Object.values(l.screenshotCaptions)].join(' ');
    for (const n of text.match(/\b\d+(?= (games|لعبة))/g) ?? []) expect(Number(n)).toBe(GAME_COUNT);
    expect(description(lang)).toContain(String(GAME_COUNT));
    expect(SKILLS).toHaveLength(5);
  });

  it('carries the not-a-medical-tool notice and the 13+ audience', () => {
    expect(description(lang)).toMatch(lang === 'en' ? /not a medical, diagnostic or treatment tool/ : /ليس أداة طبية أو تشخيصية أو علاجية/);
    expect(description(lang)).toMatch(/13/);
  });

  it('keywords fit 100 bytes, the limit App Store Connect applies (Arabic letters take two)', () => {
    expect(Buffer.byteLength(l.keywords, 'utf8')).toBeLessThanOrEqual(100);
  });

  it('keywords are comma separated with no empty entries or repeats', () => {
    const words = l.keywords.split(',');
    expect(words.every((w) => w.trim() === w && w.length > 0)).toBe(true);
    expect(new Set(words).size).toBe(words.length);
  });

  it('has one short caption for each store screenshot, in the order the story is told', () => {
    expect(Object.keys(l.screenshotCaptions)).toEqual(SHOTS);
    for (const caption of Object.values(l.screenshotCaptions)) expect(chars(caption)).toBeLessThanOrEqual(32);
  });

  it('uses no em dashes', () => {
    expect(JSON.stringify(l)).not.toMatch(/\u2014/);
  });
});

it('has the same description structure in both languages', () => {
  expect(listing.ar.description.length).toBe(listing.en.description.length);
  listing.ar.description.forEach((line, i) => expect(line === '').toBe(listing.en.description[i] === ''));
});
