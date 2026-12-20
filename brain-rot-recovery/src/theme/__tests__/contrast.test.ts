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
    }
  });

  it('keeps game stimulus colours visible as shapes (3:1)', () => {
    for (const v of Object.values(c.game)) expect(ratio(v, c.surface)).toBeGreaterThanOrEqual(3);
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
