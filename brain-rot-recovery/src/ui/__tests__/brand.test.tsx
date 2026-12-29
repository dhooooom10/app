import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { render, screen } from '@testing-library/react-native';

import appJson from '../../../app.json';
import { setupApp } from '@/test-utils/render';
import { markColors, palettes } from '@/theme';

import { BrandMark, BrandWordmark, MARK_STROKES, SMALL_MARK_MAX } from '../Brand';
import geometry from '../brandMark.json';

const ROOT = join(__dirname, '..', '..', '..');

describe('the MIND RESET mark', () => {
  it('draws the four strokes of the brand files, and the reveal pairs each ring arc point for point', () => {
    expect([...MARK_STROKES]).toEqual(geometry.order);
    for (const k of MARK_STROKES) {
      expect(geometry.mark.strokes[k].length).toBeGreaterThan(20);
      expect(geometry.small.strokes[k].length).toBeGreaterThan(20);
      expect(geometry.reveal.from[k]).toHaveLength(geometry.mark.strokes[k].length);
      for (const [x, y] of [...geometry.mark.strokes[k], ...geometry.small.strokes[k]]) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(100);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(100);
      }
    }
  });

  it('takes its colours from the palette: Focus in the primary teal, the others in their skill colour', () => {
    for (const c of Object.values(palettes)) {
      expect(markColors(c)).toEqual({ focus: c.primary, memory: c.skill.memory, speed: c.skill.speed, deep: c.skill.deep, logic: c.skill.logic });
    }
  });

  it('switches to the simplified mark at 40 px and below', async () => {
    setupApp({ lang: 'en' });
    type Node = { props?: Record<string, unknown>; children?: (Node | string)[] | null };
    const widths = (n: Node | string | null): number[] =>
      !n || typeof n === 'string' ? [] : [...(n.props?.d !== undefined ? [Number(n.props.strokeWidth)] : []), ...(n.children ?? []).flatMap(widths)];
    const small = await render(<BrandMark size={SMALL_MARK_MAX} />);
    expect(new Set(widths(small.toJSON() as Node))).toEqual(new Set([geometry.small.strokeWidth]));
    const main = await render(<BrandMark size={SMALL_MARK_MAX + 1} />);
    expect(new Set(widths(main.toJSON() as Node))).toEqual(new Set([geometry.mark.strokeWidth]));
  });

  it('keeps the name readable to screen readers in the wordmark', async () => {
    setupApp({ lang: 'ar' });
    await render(<BrandWordmark />);
    expect(screen.getByLabelText('MIND RESET')).toBeTruthy();
  });
});

describe('app icon and native splash', () => {
  const expo = appJson.expo;
  const splash = expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-splash-screen') as [string, Record<string, any>];

  it('paints the native splash in the app background, so the logo animation starts on the same frame', () => {
    expect(splash[1].backgroundColor).toBe(palettes.light.bg);
    expect(splash[1].dark.backgroundColor).toBe(palettes.dark.bg);
    expect(splash[1].image).toBe('./assets/splash-blank.png');
    expect(splash[1].dark.image).toBe('./assets/splash-blank.png');
  });

  it('puts the icon on the dark surface tone', () => {
    expect(expo.android.adaptiveIcon.backgroundColor).toBe(palettes.dark.surface);
  });

  it('ships every icon file app.json names', () => {
    const paths = [
      expo.icon,
      expo.ios.icon.light,
      expo.ios.icon.dark,
      expo.ios.icon.tinted,
      expo.android.adaptiveIcon.foregroundImage,
      expo.android.adaptiveIcon.backgroundImage,
      expo.android.adaptiveIcon.monochromeImage,
      expo.web.favicon,
      splash[1].image,
    ];
    for (const p of paths) expect(existsSync(join(ROOT, p))).toBe(true);
  });

  it('gives Apple an icon without transparency (PNG colour type 2: RGB)', () => {
    for (const p of [expo.icon, expo.ios.icon.light, expo.ios.icon.tinted]) {
      const png = readFileSync(join(ROOT, p));
      expect(png.readUInt32BE(16)).toBe(1024);
      expect(png[25]).toBe(2);
    }
  });
});
