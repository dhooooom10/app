import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useT } from '@/i18n';
import { curves, duration, HIT, useTheme } from '@/theme';

import { haptic } from './haptics';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

interface Props {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconColor?: string;
  onPress?: () => void;
  right?: ReactNode;
  chevron?: boolean;
  destructive?: boolean;
  testID?: string;
}

export function ListItem({ title, subtitle, icon, iconColor, onPress, right, chevron = !!onPress, destructive, testID }: Props) {
  const { c, space, radius } = useTheme();
  const color = destructive ? c.danger : c.text;
  const content = (
    <>
      {icon ? (
        <View style={[styles.icon, { backgroundColor: c.surfaceAlt, borderRadius: radius.sm }]}>
          <Icon name={icon} size={20} color={iconColor ?? color} />
        </View>
      ) : null}
      <View style={styles.body}>
        <Text variant="label" color={color}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" muted>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {chevron ? <Icon name="chevronRight" size={20} color={c.textMuted} /> : null}
    </>
  );
  const style = [styles.row, { paddingVertical: space.sm, gap: space.md }];
  if (!onPress) return <View style={style} testID={testID}>{content}</View>;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [style, { opacity: pressed ? 0.7 : 1 }]}
    >
      {content}
    </Pressable>
  );
}

const TRACK_W = 44;
const TRACK_H = 26;
const BORDER = 2;
const THUMB = 18;
const PAD = (TRACK_H - 2 * BORDER - THUMB) / 2;
const TRAVEL = TRACK_W - 2 * BORDER - 2 * PAD - THUMB;

/**
 * A setting that is on or off. The whole row (at least 48 dp tall) is the control, announced as a
 * switch; the drawn switch only shows the state. The thumb moves toward the inline end when on,
 * so it mirrors in right-to-left layouts.
 */
export function ToggleRow({
  title,
  subtitle,
  icon,
  value,
  onChange,
  testID,
  wellness,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  value: boolean;
  onChange: (v: boolean) => void;
  testID?: string;
  /** Use the Digital Wellness colour for the on state. */
  wellness?: boolean;
}) {
  const { c, space, radius, reduceMotion } = useTheme();
  const { rtl } = useT();
  const on = wellness ? c.wellness : c.primary;
  const progress = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    progress.value = withTiming(value ? 1 : 0, { duration: reduceMotion ? 0 : duration.fast, easing: curves.out });
  }, [value, reduceMotion, progress]);
  // Off: an outlined track with a muted thumb. On: a filled track with a light thumb. Position tells the state too.
  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [c.surfaceAlt, on]),
    borderColor: interpolateColor(progress.value, [0, 1], [c.textMuted, on]),
  }));
  const thumb = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [c.textMuted, c.surface]),
    transform: [{ translateX: progress.value * TRAVEL * (rtl ? -1 : 1) }],
  }));
  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={() => {
        haptic.tap();
        onChange(!value);
      }}
      style={({ pressed }) => [styles.row, { paddingVertical: space.sm, gap: space.md, opacity: pressed ? 0.7 : 1 }]}
    >
      {icon ? (
        <View style={[styles.icon, { backgroundColor: c.surfaceAlt, borderRadius: radius.sm }]}>
          <Icon name={icon} size={20} color={c.text} />
        </View>
      ) : null}
      <View style={styles.body}>
        <Text variant="label">{title}</Text>
        {subtitle ? (
          <Text variant="caption" muted>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.thumb, thumb]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: HIT },
  icon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
  track: { width: TRACK_W, height: TRACK_H, borderRadius: TRACK_H / 2, borderWidth: BORDER, padding: PAD, alignItems: 'flex-start' },
  thumb: { width: THUMB, height: THUMB, borderRadius: THUMB / 2 },
});
