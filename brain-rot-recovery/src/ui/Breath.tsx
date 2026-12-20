import { memo, useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { curves, duration, useTheme } from '@/theme';

const SMALL = 0.62;

/**
 * The breathing orb of Digital Wellness: grows over 4 s on the in-breath and settles over 6 s
 * on the out-breath. Follows `phase` step by step, or `loop`s on its own (focus sessions).
 * With reduce motion it stays still; the words beside it carry the rhythm.
 */
export function BreathOrb({ size = 240, phase, loop = false, children }: { size?: number; phase?: 'in' | 'out'; loop?: boolean; children?: ReactNode }) {
  const { c, reduceMotion } = useTheme();
  const s = useSharedValue(reduceMotion ? 0.82 : SMALL);

  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(s);
      s.value = 0.82;
      return;
    }
    if (loop) {
      s.value = withRepeat(
        withSequence(withTiming(1, { duration: duration.breatheIn, easing: curves.breathe }), withTiming(SMALL, { duration: duration.breatheOut, easing: curves.breathe })),
        -1,
      );
      return () => cancelAnimation(s);
    }
    if (phase) s.value = withTiming(phase === 'in' ? 1 : SMALL, { duration: phase === 'in' ? duration.breatheIn : duration.breatheOut, easing: curves.breathe });
  }, [phase, loop, reduceMotion, s]);

  const orb = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const r = size / 2;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill} accessible={false}>
        <Circle cx={r} cy={r} r={r - 1.5} fill="none" stroke={c.wellness} strokeOpacity={0.28} strokeWidth={1.5} />
        <Circle cx={r} cy={r} r={r * SMALL - 1} fill="none" stroke={c.wellness} strokeOpacity={0.22} strokeWidth={1} strokeDasharray="2 6" />
      </Svg>
      <Animated.View
        style={[
          { position: 'absolute', width: size - 8, height: size - 8, borderRadius: size, backgroundColor: c.wellnessSoft, borderWidth: 1.5, borderColor: c.wellness },
          orb,
        ]}
      />
      {/* A View keeps children above the orb on web, where an unpositioned svg would paint under it. */}
      {children ? <View pointerEvents="box-none">{children}</View> : null}
    </View>
  );
}

/** Small drawn marks for the wellness entries: breath (rings), focus (an arc closing), rest (a moon). */
function MarkBase({ kind, size = 44, color }: { kind: 'breath' | 'focus' | 'rest'; size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 44 44" accessible={false}>
      {kind === 'breath' ? (
        <>
          <Circle cx={22} cy={22} r={19} fill="none" stroke={color} strokeWidth={1.5} strokeOpacity={0.45} />
          <Circle cx={22} cy={22} r={13} fill="none" stroke={color} strokeWidth={1.5} strokeOpacity={0.7} />
          <Circle cx={22} cy={22} r={7} fill={color} />
        </>
      ) : kind === 'focus' ? (
        <>
          <Circle cx={22} cy={22} r={17} fill="none" stroke={color} strokeWidth={1.5} strokeOpacity={0.35} />
          <Path d="M22 5 A17 17 0 1 1 7.3 30.5" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
          <Circle cx={22} cy={22} r={3} fill={color} />
        </>
      ) : (
        <>
          <Path d="M27 8 A14 14 0 1 0 36 27 A11 11 0 1 1 27 8 Z" fill={color} />
          <Circle cx={12} cy={11} r={1.4} fill={color} fillOpacity={0.6} />
          <Circle cx={8} cy={20} r={1} fill={color} fillOpacity={0.5} />
        </>
      )}
    </Svg>
  );
}
export const WellnessMark = memo(MarkBase);
