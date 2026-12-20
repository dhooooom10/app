import { memo, useId, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Line, Path, Pattern, Rect } from 'react-native-svg';

import type { Skill } from '@/core/types';
import { useTheme } from '@/theme';

/**
 * Category identity, drawn in code (no image assets):
 *   focus  → concentric target   / rings pattern
 *   memory → 2×2 squares         / dot grid
 *   logic  → triangle            / triangle lattice
 *   speed  → double chevron      / diagonal lines
 *   deep   → moon over waves     / soft waves
 * The shape always travels with the colour, so a category is recognisable without colour.
 */
function GlyphBase({ skill, size = 24, color, stroke = 2.2 }: { skill: Skill; size?: number; color: string; stroke?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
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
}: {
  segments: { color: string; done: boolean }[];
  size?: number;
  stroke?: number;
  gapDeg?: number;
  track?: string;
  children?: ReactNode;
  accessibilityLabel?: string;
}) {
  const { c } = useTheme();
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const n = Math.max(1, segments.length);
  const span = 360 / n;
  const arc = (i: number) => {
    const a0 = ((-90 + i * span + gapDeg / 2) * Math.PI) / 180;
    const a1 = ((-90 + (i + 1) * span - gapDeg / 2) * Math.PI) / 180;
    const large = span - gapDeg > 180 ? 1 : 0;
    return `M${cx + r * Math.cos(a0)} ${cx + r * Math.sin(a0)} A${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(a1)} ${cx + r * Math.sin(a1)}`;
  };
  return (
    <View style={{ width: size, height: size }} accessible={!!accessibilityLabel} accessibilityRole={accessibilityLabel ? 'progressbar' : undefined} accessibilityLabel={accessibilityLabel}>
      <Svg width={size} height={size}>
        {n === 1 ? (
          <Circle cx={cx} cy={cx} r={r} stroke={segments[0]?.done ? segments[0].color : (track ?? c.surfaceAlt)} strokeWidth={stroke} fill="none" />
        ) : (
          segments.map((s, i) => <Path key={i} d={arc(i)} stroke={s.done ? s.color : (track ?? c.surfaceAlt)} strokeWidth={stroke} strokeLinecap="round" fill="none" />)
        )}
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center' } });
