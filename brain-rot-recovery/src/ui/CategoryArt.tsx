import { Fragment, memo, useId, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Line, Path, Pattern, Rect } from 'react-native-svg';

import type { Skill } from '@/core/types';
import { useT } from '@/i18n';
import { fontFamily, MAX_FONT_SCALE, SECOND_LINE_AT, useTextZoom, useTheme } from '@/theme';

import { sizeForColumn } from './fit';
import { haptic } from './haptics';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

/**
 * Category identity, drawn in code (no image assets):
 *   focus  → concentric target   / rings pattern
 *   memory → 2×2 squares         / dot grid
 *   logic  → triangle            / triangle lattice
 *   speed  → double chevron      / diagonal lines
 *   deep   → moon over waves     / soft waves
 * The shape always travels with the colour, so a category is recognisable without colour.
 * The speed chevrons point forward, which is left in Arabic, so they mirror with the reading direction.
 */
function GlyphBase({ skill, size = 24, color, stroke = 2.2 }: { skill: Skill; size?: number; color: string; stroke?: number }) {
  const { rtl } = useT();
  const flip = skill === 'speed' && rtl;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false} style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      {skill === 'focus' ? (
        <>
          <Circle cx={12} cy={12} r={9} fill="none" stroke={color} strokeWidth={stroke} />
          <Circle cx={12} cy={12} r={4.2} fill="none" stroke={color} strokeWidth={stroke} />
          <Circle cx={12} cy={12} r={1.4} fill={color} />
        </>
      ) : skill === 'memory' ? (
        <>
          <Rect x={3} y={3} width={7.5} height={7.5} rx={2} fill={color} />
          <Rect x={13.5} y={3} width={7.5} height={7.5} rx={2} fill="none" stroke={color} strokeWidth={stroke} />
          <Rect x={3} y={13.5} width={7.5} height={7.5} rx={2} fill="none" stroke={color} strokeWidth={stroke} />
          <Rect x={13.5} y={13.5} width={7.5} height={7.5} rx={2} fill={color} />
        </>
      ) : skill === 'logic' ? (
        <>
          <Path d="M12 3 L21 19 H3 Z" fill="none" stroke={color} strokeWidth={stroke} strokeLinejoin="round" />
          <Path d="M12 10 L15.5 16 H8.5 Z" fill={color} />
        </>
      ) : skill === 'speed' ? (
        <>
          <Path d="M5 5 L12 12 L5 19" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M12 5 L19 12 L12 19" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" opacity={0.55} />
        </>
      ) : (
        <>
          <Circle cx={12} cy={8} r={3.6} fill={color} />
          <Path d="M3.5 15.5 Q7.75 12.5 12 15.5 T20.5 15.5" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" />
          <Path d="M3.5 19.5 Q7.75 16.5 12 19.5 T20.5 19.5" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" opacity={0.5} />
        </>
      )}
    </Svg>
  );
}
export const CategoryGlyph = memo(GlyphBase);

function PatternBase({ skill, color, opacity = 1, style }: { skill: Skill; color: string; opacity?: number; style?: StyleProp<ViewStyle> }) {
  const id = `p-${skill}-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const tile: Record<Skill, { w: number; h: number; rotate?: number; body: ReactNode }> = {
    focus: {
      w: 60,
      h: 60,
      body: (
        <>
          <Circle cx={30} cy={30} r={22} fill="none" stroke={color} strokeWidth={1} />
          <Circle cx={30} cy={30} r={10} fill="none" stroke={color} strokeWidth={1} />
        </>
      ),
    },
    memory: { w: 22, h: 22, body: <Circle cx={11} cy={11} r={1.6} fill={color} /> },
    logic: { w: 40, h: 34.64, body: <Path d="M0 34.64 L20 0 L40 34.64 Z" fill="none" stroke={color} strokeWidth={1} /> },
    speed: { w: 18, h: 18, rotate: 35, body: <Line x1={0} y1={0} x2={0} y2={18} stroke={color} strokeWidth={1} /> },
    deep: { w: 80, h: 24, body: <Path d="M0 12 Q20 4 40 12 T80 12" fill="none" stroke={color} strokeWidth={1} /> },
  };
  const t = tile[skill];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }, style]} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width={t.w} height={t.h} patternUnits="userSpaceOnUse" patternTransform={t.rotate ? `rotate(${t.rotate})` : undefined}>
            {t.body}
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
/** Low-contrast background texture for a category surface. Purely decorative. */
export const CategoryPattern = memo(PatternBase);

/**
 * Segmented ring: one arc per item, coloured when done. Used for "today's plan"
 * (one segment per exercise, in its category colour). Gaps keep it countable.
 */
export function SegmentRing({
  segments,
  size = 132,
  stroke = 14,
  gapDeg = 8,
  track,
  children,
  accessibilityLabel,
  testID,
}: {
  /**
   * One segment per exercise: `color` when done, `pending` (or the track) until then. The `next` exercise also gets a
   * thin line of its colour along the middle of its pending segment, so an untouched day shows where to start.
   */
  segments: { color: string; done: boolean; pending?: string; next?: boolean }[];
  size?: number;
  stroke?: number;
  gapDeg?: number;
  track?: string;
  children?: ReactNode;
  accessibilityLabel?: string;
  testID?: string;
}) {
  const { c } = useTheme();
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const n = Math.max(1, segments.length);
  const span = 360 / n;
  // Round caps reach stroke/2 past each end of the arc; widen the cut so the visible gap stays gapDeg.
  const cut = gapDeg + ((stroke / r) * 180) / Math.PI;
  const arc = (i: number) => {
    const a0 = ((-90 + i * span + cut / 2) * Math.PI) / 180;
    const a1 = ((-90 + (i + 1) * span - cut / 2) * Math.PI) / 180;
    const large = span - cut > 180 ? 1 : 0;
    return `M${cx + r * Math.cos(a0)} ${cx + r * Math.sin(a0)} A${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(a1)} ${cx + r * Math.sin(a1)}`;
  };
  return (
    <View testID={testID} style={{ width: size, height: size }} accessible={!!accessibilityLabel} accessibilityRole={accessibilityLabel ? 'progressbar' : undefined} accessibilityLabel={accessibilityLabel}>
      <Svg width={size} height={size}>
        {n === 1 ? (
          <Circle cx={cx} cy={cx} r={r} stroke={segments[0]?.done ? segments[0].color : (segments[0]?.pending ?? track ?? c.surfaceAlt)} strokeWidth={stroke} fill="none" />
        ) : (
          segments.map((s, i) => (
            <Fragment key={i}>
              <Path d={arc(i)} stroke={s.done ? s.color : (s.pending ?? track ?? c.surfaceAlt)} strokeWidth={stroke} strokeLinecap="round" fill="none" />
              {s.next && !s.done ? <Path d={arc(i)} stroke={s.color} strokeWidth={Math.round(stroke * 0.4)} strokeLinecap="round" fill="none" /> : null}
            </Fragment>
          ))
        )}
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center' } });

/**
 * Flat saturated category tile: colour, pattern, glyph and name. Ink on colour,
 * so it reads in both themes. The shape carries the meaning, not only the colour.
 */
/** How far skill tiles grow with the text: they sit in a row that scrolls sideways, so growing costs no layout. */
export const TILE_GROW_MAX = 1.6;

/**
 * A skill tile. With larger text the tile grows (up to TILE_GROW_MAX), shows the short skill name when one is given
 * ("Speed" for "Processing speed"), and its label shrinks only if a word would still not fit the tile whole.
 */
export function CategoryTile({
  skill,
  label,
  shortLabel,
  onPress,
  width = 112,
  height = 124,
  testID,
}: {
  skill: Skill;
  label: string;
  shortLabel?: string;
  onPress: () => void;
  width?: number;
  height?: number;
  testID?: string;
}) {
  const { c, radius, space, type } = useTheme();
  const zoom = useTextZoom();
  const sys = Math.min(useWindowDimensions().fontScale || 1, MAX_FONT_SCALE);
  const grow = Math.max(1, Math.min(zoom, TILE_GROW_MAX));
  const w = Math.round(width * grow);
  const shown = shortLabel && zoom >= SECOND_LINE_AT - 1e-6 ? shortLabel : label;
  const base = type('label');
  const size = Number(base.fontSize) * sys;
  const fitted = sizeForColumn(shown, size, w - 2 * space.md, 'semibold');
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={{
        width: w,
        height: Math.round(height * grow),
        borderRadius: radius.lg,
        backgroundColor: c.skillBlock[skill],
        padding: space.md,
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}
    >
      <CategoryPattern skill={skill} color={c.onSkillBlock} opacity={0.16} />
      <CategoryGlyph skill={skill} size={32} color={c.onSkillBlock} />
      <Text
        variant="label"
        color={c.onSkillBlock}
        numberOfLines={2}
        style={[{ fontFamily: fontFamily.semibold }, fitted < size ? { fontSize: fitted / sys, lineHeight: Math.round((Number(base.lineHeight) * fitted) / size) } : null]}
        testID={testID ? `${testID}-label` : undefined}
      >
        {shown}
      </Text>
    </PressableScale>
  );
}
