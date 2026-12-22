import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

export const FADE_HEIGHT = 40;

/**
 * Sits on the top edge of a sticky footer. Content scrolling under the footer fades out over 40 px
 * (solid for the last 30%) instead of being cut through a line of text, which also hints that more
 * is below. Scroll views that use it keep at least FADE_HEIGHT of bottom padding.
 */
export function ScrollFade({ color }: { color?: string }) {
  const { c } = useTheme();
  // SVG ids are document-wide on web, so each fade gets its own.
  const id = `fade${useId().replace(/[^A-Za-z0-9]/g, '')}`;
  const bg = color ?? c.bg;
  return (
    <View pointerEvents="none" style={styles.fade} testID="scroll-fade">
      <Svg width="100%" height={FADE_HEIGHT}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={bg} stopOpacity={0} />
            <Stop offset="0.7" stopColor={bg} stopOpacity={1} />
            <Stop offset="1" stopColor={bg} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={FADE_HEIGHT} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ fade: { position: 'absolute', left: 0, right: 0, top: -FADE_HEIGHT, height: FADE_HEIGHT } });
