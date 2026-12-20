import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { curves, duration, useTheme } from '@/theme';
import type { BadgeTier } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';

/** Rounded hexagon path centred in a size×size box. */
function hexPath(size: number, inset: number) {
  const r = size / 2 - inset;
  const c = size / 2;
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = ((60 * i - 90) * Math.PI) / 180;
    return [c + r * Math.cos(a), c + r * Math.sin(a)];
  });
  return `M${pts.map((p) => p.join(' ')).join(' L')} Z`;
}

/**
 * Badge medal: a hexagon in the tier colour with the badge icon. Locked medals are an outline
 * with a lock, so earned and locked differ by shape and icon as well as colour.
 * `unlock` plays a one-time arrival (scale and fade, ease-out, no bounce; static with reduce motion).
 */
export function Medal({
  tier,
  icon,
  earned,
  size = 52,
  unlock = false,
  delay = 0,
}: {
  tier: BadgeTier;
  icon: IconName;
  earned: boolean;
  size?: number;
  unlock?: boolean;
  delay?: number;
}) {
  const { c, reduceMotion } = useTheme();
  const p = useSharedValue(unlock && !reduceMotion ? 0 : 1);
  useEffect(() => {
    if (!unlock || reduceMotion) return;
    p.value = withDelay(delay, withTiming(1, { duration: duration.appearSlow, easing: curves.outExpo }));
  }, [unlock, reduceMotion, delay, p]);
  const anim = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ scale: 0.7 + 0.3 * p.value }] }));

  const fill = earned ? c.tierSoft[tier] : 'transparent';
  const stroke = earned ? c.tier[tier] : c.border;
  return (
    <Animated.View style={[{ width: size, height: size }, anim]} accessible={false}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Path d={hexPath(size, 2)} fill={fill} stroke={stroke} strokeWidth={earned ? 2.5 : 1.5} strokeLinejoin="round" strokeDasharray={earned ? undefined : '4 4'} />
        {earned ? <Path d={hexPath(size, 7)} fill="none" stroke={c.tier[tier]} strokeOpacity={0.35} strokeWidth={1} strokeLinejoin="round" /> : null}
      </Svg>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={earned ? icon : 'lock'} size={size * 0.42} color={earned ? c.tier[tier] : c.textMuted} />
      </View>
    </Animated.View>
  );
}
