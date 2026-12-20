import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { curves, duration as durations, useTheme } from '@/theme';

/**
 * Staged entrance: fades in and rises a few points after `delay` ms (ease-out, no bounce).
 * Changing `trigger` plays it again (e.g. a new round). With reduce motion it simply appears.
 */
export function Reveal({
  children,
  delay = 0,
  rise = 8,
  duration = durations.appear,
  trigger,
  style,
}: {
  children: ReactNode;
  delay?: number;
  rise?: number;
  duration?: number;
  trigger?: unknown;
  style?: StyleProp<ViewStyle>;
}) {
  const { reduceMotion } = useTheme();
  const p = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      p.value = 1;
      return;
    }
    p.value = 0;
    p.value = withDelay(delay, withTiming(1, { duration, easing: curves.out }));
  }, [trigger, delay, duration, reduceMotion, p]);

  const anim = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * rise }] }));
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}
