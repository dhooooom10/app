import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { duration, pressScale, springs, useTheme } from '@/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<ComponentProps<typeof Pressable>, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** How far it shrinks while pressed (1 = not at all). */
  scaleTo?: number;
};

/**
 * Pressable with a physical press: a small, near-critically-damped scale on the UI
 * thread, so it responds on touch-down. With reduced motion it only dims.
 */
export function PressableScale({ scaleTo = pressScale, style, onPressIn, onPressOut, disabled, ...rest }: Props) {
  const { reduceMotion } = useTheme();
  const pressed = useSharedValue(0);
  // The dim multiplies the element's own opacity (e.g. a disabled button at 0.45) instead of replacing it.
  const base = StyleSheet.flatten(style)?.opacity;
  const baseOpacity = typeof base === 'number' ? base : 1;
  const anim = useAnimatedStyle(() => {
    if (reduceMotion) return { opacity: baseOpacity * (1 - pressed.value * 0.15) };
    return { transform: [{ scale: 1 - pressed.value * (1 - scaleTo) }] };
  });
  return (
    <AnimatedPressable
      disabled={disabled}
      onPressIn={(e) => {
        pressed.value = reduceMotion ? withTiming(1, { duration: duration.fast }) : withSpring(1, springs.press);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressed.value = reduceMotion ? withTiming(0, { duration: duration.fast }) : withSpring(0, springs.press);
        onPressOut?.(e);
      }}
      style={[style, anim]}
      {...rest}
    />
  );
}
