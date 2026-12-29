import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { APP_NAME } from '@/constants/brand';
import { markColors, useTheme } from '@/theme';

import geometry from './brandMark.json';

/**
 * The MIND RESET mark: the app's former ring of skill strokes redrawn as a brain seen from above, in four strokes,
 * with the gap between the two halves left open. Geometry comes from the brand files (src/ui/brandMark.json, made by
 * tools-mindreset/brand_app.py); colours come from the palette (markColors), so the mark follows the theme.
 */
export const MARK_STROKES = ['focus', 'memory', 'speed', 'deep'] as const;
export type MarkKey = (typeof MARK_STROKES)[number];

/** Polyline points [x0, y0, x1, y1, ...] in the mark's 100 × 100 box. */
export function flat(points: readonly (readonly number[])[]): number[] {
  return points.flatMap((p) => [p[0], p[1]]);
}

/** SVG path of a flat polyline. */
export function polyline(xy: readonly number[]): string {
  let d = '';
  for (let i = 0; i < xy.length; i += 2) d += `${i ? 'L' : 'M'}${xy[i]} ${xy[i + 1]}`;
  return d;
}

const MAIN = Object.fromEntries(MARK_STROKES.map((k) => [k, polyline(flat(geometry.mark.strokes[k]))])) as Record<MarkKey, string>;
const SMALL = Object.fromEntries(MARK_STROKES.map((k) => [k, polyline(flat(geometry.small.strokes[k]))])) as Record<MarkKey, string>;

/** Below this size the simplified mark is used: thicker strokes and wider gaps, so it stays a brain at 16–40 px. */
export const SMALL_MARK_MAX = geometry.small.maxSize;

export function BrandMark({ size = 22 }: { size?: number }) {
  const { c } = useTheme();
  const colors = markColors(c);
  const small = size <= SMALL_MARK_MAX;
  const paths = small ? SMALL : MAIN;
  const width = small ? geometry.small.strokeWidth : geometry.mark.strokeWidth;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false} testID="brand-mark">
      {MARK_STROKES.map((k) => (
        <Path key={k} d={paths[k]} stroke={colors[k]} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ))}
    </Svg>
  );
}

/** The wordmark as drawn in the brand files (MIND in Medium, RESET in Light, IBM Plex Sans), as outlines. */
export function WordmarkPaths({ color }: { color: string }) {
  return (
    <>
      {geometry.words.wordmark.map((p, i) => (
        <G key={i} transform={`translate(${p.x} ${p.y})`}>
          <Path d={p.d} fill={color} />
        </G>
      ))}
    </>
  );
}

/** The Arabic tagline set to the wordmark's width, as outlines (the lockup construction). */
export function TaglinePaths({ color }: { color: string }) {
  return (
    <>
      {geometry.words.tagline.map((p, i) => (
        <G key={i} transform={`translate(${p.x} ${p.y})`}>
          <Path d={p.d} fill={color} />
        </G>
      ))}
    </>
  );
}

const WORD = geometry.words;

/** The outlined wordmark alone, `capHeight` tall, in the text colour. Not announced: the caller labels it. */
export function Wordmark({ capHeight }: { capHeight: number }) {
  const { c } = useTheme();
  return (
    <Svg width={(WORD.width / WORD.wordmarkHeight) * capHeight} height={capHeight} viewBox={`0 0 ${WORD.width} ${WORD.wordmarkHeight}`} accessible={false}>
      <WordmarkPaths color={c.text} />
    </Svg>
  );
}

/** Horizontal lockup without the tagline: the mark, then the wordmark. The name is Latin in every language. */
export function BrandWordmark({ size = 15 }: { size?: number }) {
  // `size` is the font size the text wordmark had; the outlined wordmark keeps its cap height.
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessible accessibilityRole="header" accessibilityLabel={APP_NAME}>
      <BrandMark size={Math.round(size * 1.45)} />
      <Wordmark capHeight={Math.round(size * 0.72)} />
    </View>
  );
}
