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
