import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { SKILLS } from '@/core/types';

import { palettes, type ColorScheme } from '../tokens';

/** WCAG 2.x relative luminance / contrast, computed independently of scripts/palette.mjs. */
function lum(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
/** Distance in OKLab (0 = same colour). About 0.1 and up reads as a different colour at a glance. */
function oklabDistance(a: string, b: string) {
  const lab = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * bl);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * bl);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * bl);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  };
  const [p, q] = [lab(a), lab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

describe.each<ColorScheme>(['dark', 'light'])('%s palette', (scheme) => {
  const c = palettes[scheme];
  it.each([
    ['text/bg', c.text, c.bg],
    ['text/surface', c.text, c.surface],
    ['text/surfaceAlt', c.text, c.surfaceAlt],
    ['muted/bg', c.textMuted, c.bg],
    ['muted/surface', c.textMuted, c.surface],
    ['onPrimary/primary', c.onPrimary, c.primary],
    ['primary/surface', c.primary, c.surface],
    ['accent/surface', c.accent, c.surface],
    ['miss/surface', c.miss, c.surface],
    ['success/surface', c.success, c.surface],
    ['danger/surface', c.danger, c.surface],
    ['wellness/wellnessBg', c.wellness, c.wellnessBg],
    ['text/wellnessBg', c.text, c.wellnessBg],
  ])('%s meets AA for text (4.5:1)', (_, fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps every category readable as text and as an ink-on-colour block', () => {
    for (const s of SKILLS) {
      expect(ratio(c.skill[s], c.surface)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(c.onSkillBlock, c.skillBlock[s])).toBeGreaterThanOrEqual(4.5);
      expect(ratio(c.onSkillAction, c.skillAction[s])).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('gives no category the primary colour, so a category tile never looks like the main button', () => {
    for (const s of SKILLS) {
      expect(oklabDistance(c.skillBlock[s], c.primary)).toBeGreaterThanOrEqual(0.1);
      expect(oklabDistance(c.skill[s], c.primary)).toBeGreaterThanOrEqual(0.1);
    }
  });

  it('keeps the bronze medal apart from the Speed colour and from gold', () => {
    expect(oklabDistance(c.tier.bronze, c.skill.speed)).toBeGreaterThanOrEqual(0.1);
    expect(oklabDistance(c.tier.bronze, c.tier.gold)).toBeGreaterThanOrEqual(0.1);
  });

  it('fills every button of a theme the same way: bright with ink in dark, deep with light text in light', () => {
    const fillLum = [c.primary, c.wellness, ...SKILLS.map((s) => c.skillAction[s])].map(lum);
    const inkLum = [c.onPrimary, c.onWellness, c.onSkillAction].map(lum);
    if (scheme === 'dark') expect(Math.min(...fillLum)).toBeGreaterThan(Math.max(...inkLum));
    else expect(Math.max(...fillLum)).toBeLessThan(Math.min(...inkLum));
  });

  it('keeps game stimulus colours visible as shapes (3:1)', () => {
    for (const v of Object.values(c.game)) expect(ratio(v, c.surface)).toBeGreaterThanOrEqual(3);
  });

  it('keeps an empty progress bar visible on the page and on cards, but quieter than a control', () => {
    for (const bg of [c.bg, c.surface]) {
      expect(ratio(c.track, bg)).toBeGreaterThanOrEqual(1.5);
      expect(ratio(c.track, bg)).toBeLessThan(ratio(c.trackStrong, bg));
    }
  });

  it('never uses pure black or pure white', () => {
    const all = JSON.stringify(c).toUpperCase();
    expect(all).not.toMatch(/#000000|#FFFFFF/);
  });
});

describe('mistakes are never shown in alarm red', () => {
  it('no game uses the destructive `danger` colour', () => {
    const files: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(f) && !/\.test\./.test(f)) files.push(p);
      }
    };
    walk(join(__dirname, '../../games'));
    const offenders = files.filter((f) => /\bc\.danger|tone="danger"|'danger'/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
