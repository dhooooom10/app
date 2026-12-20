import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { curves, duration } from '@/theme';

/**
 * A card that turns over in 3D: `back` while face down, `front` once `up`.
 * Faces also swap opacity at the edge-on midpoint, so it reads correctly even where
 * backface culling is unreliable. With reduce motion the faces swap without turning.
 */
export function FlipCard({
  up,
  front,
  back,
  frontStyle,
  backStyle,
  reduceMotion,
  style,
}: {
  up: boolean;
  front: ReactNode;
  back: ReactNode;
  frontStyle?: StyleProp<ViewStyle>;
  backStyle?: StyleProp<ViewStyle>;
  reduceMotion: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const p = useSharedValue(up ? 1 : 0);

  useEffect(() => {
    p.value = reduceMotion ? (up ? 1 : 0) : withTiming(up ? 1 : 0, { duration: duration.normal, easing: curves.inOut });
  }, [up, reduceMotion, p]);

  const backAnim = useAnimatedStyle(() => ({
    opacity: p.value < 0.5 ? 1 : 0,
    transform: [{ perspective: 700 }, { rotateY: `${p.value * 180}deg` }],
  }));
  const frontAnim = useAnimatedStyle(() => ({
    opacity: p.value >= 0.5 ? 1 : 0,
    transform: [{ perspective: 700 }, { rotateY: `${(p.value - 1) * 180}deg` }],
  }));

  return (
    <View style={style}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.face, backStyle, backAnim]} pointerEvents="none">
        {back}
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, styles.face, frontStyle, frontAnim]} pointerEvents="none">
        {front}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  face: { alignItems: 'center', justifyContent: 'center', backfaceVisibility: 'hidden', overflow: 'hidden' },
});
