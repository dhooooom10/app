import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/theme';

/** Horizontal progress bar. Fills from the reading start (right in Arabic). */
export function ProgressBar({ value, color, height = 8, track, testID }: { value: number; color?: string; height?: number; track?: string; testID?: string }) {
  const { c } = useTheme();
  const v = Math.max(0, Math.min(1, value));
  return (
    <View
      testID={testID}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      style={{ height, borderRadius: height, backgroundColor: track ?? c.track, overflow: 'hidden', flexDirection: 'row' }}
    >
      <View style={{ width: `${v * 100}%`, backgroundColor: color ?? c.primary, borderRadius: height }} />
    </View>
  );
}

/** One line of text drawn inside a ring: its wanted font size and its average character width in em. */
export interface RingLine {
  text: string;
  size: number;
  em: number;
}

/** Line box height of ring text as a share of its font size; text drawn with fitRingLines uses this line height. */
export const RING_LINE = 1.15;

/**
 * Font sizes for lines of text stacked in the middle of a ring, so they stay inside the hole at any text size. Lines keep
 * their wanted sizes while they fit; otherwise all shrink together until every glyph row fits the circle's width at its
 * height. Text drawn with these sizes turns system scaling off: the wanted sizes already include the text zoom.
 */
export function fitRingLines(ring: number, stroke: number, lines: RingLine[]): number[] {
  const R = (ring - 2 * stroke) / 2 - 2;
  const fits = (k: number) => {
    const total = lines.reduce((sum, l) => sum + l.size * k * RING_LINE, 0);
    let top = -total / 2;
    return lines.every((l) => {
      const fs = l.size * k;
      const pad = ((RING_LINE - 0.8) / 2) * fs; // leading above and below the glyphs
      const edge = Math.max(Math.abs(top + pad), Math.abs(top + fs * RING_LINE - pad));
      top += fs * RING_LINE;
      return edge < R && Array.from(l.text).length * l.em * fs <= 2 * Math.sqrt(R * R - edge * edge);
    });
  };
  let k = 1;
  if (!fits(1)) {
    let lo = 0.2;
    let hi = 1;
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) lo = mid;
      else hi = mid;
    }
    k = lo;
  }
  return lines.map((l) => Math.floor(l.size * k));
}

/** Circular progress (used for the daily plan and timers). */
export function ProgressRing({
  value,
  size = 72,
  stroke = 8,
  color,
  track,
  children,
  testID,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: React.ReactNode;
  testID?: string;
}) {
  const { c } = useTheme();
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <View testID={testID} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track ?? c.surfaceAlt} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color ?? c.primary}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={circ * (1 - v)}
        />
      </Svg>
      {children}
    </View>
  );
}
