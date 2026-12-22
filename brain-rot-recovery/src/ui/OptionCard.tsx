import { Pressable, StyleSheet, View } from 'react-native';

import { HIT, useTheme } from '@/theme';

import { haptic } from './haptics';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

/** A large single-choice option (radio semantics). */
export function OptionCard({
  title,
  meta,
  subtitle,
  note,
  icon,
  selected,
  onPress,
  testID,
  wellness,
  dir,
}: {
  title: string;
  /** Short detail on the title line, e.g. an age range. */
  meta?: string;
  subtitle?: string;
  note?: string;
  icon?: IconName;
  selected: boolean;
  onPress: () => void;
  testID?: string;
  /** Digital Wellness colours for the selected state. */
  wellness?: boolean;
  /** Text direction for a card shown outside the app's own direction (the language step's preview):
   *  every line then starts on the same edge, even a line in the other script. */
  dir?: 'rtl' | 'ltr';
}) {
  const { c, radius, space } = useTheme();
  const line = dir ? { writingDirection: dir } : undefined;
  const tone = wellness ? { on: c.wellness, soft: c.wellnessSoft, ink: c.onWellness, off: 'transparent' } : { on: c.primary, soft: c.primarySoft, ink: c.onPrimary, off: c.surface };
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={[title, meta, subtitle, note].filter(Boolean).join('، ')}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.card,
        {
          borderRadius: radius.lg,
          paddingHorizontal: space.lg,
          paddingVertical: space.md,
          gap: space.md,
          backgroundColor: selected ? tone.soft : tone.off,
          borderColor: selected ? tone.on : c.border,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      {icon ? <Icon name={icon} color={selected ? tone.on : c.textMuted} size={26} /> : null}
      <View style={styles.body}>
        {meta ? (
          <View style={[styles.titleRow, { gap: space.sm }]}>
            <Text variant="bodyStrong" style={line}>
              {title}
            </Text>
            <Text variant="caption" muted style={line}>
              {meta}
            </Text>
          </View>
        ) : (
          <Text variant="bodyStrong" style={line}>
            {title}
          </Text>
        )}
        {subtitle ? (
          <Text variant="caption" muted style={line}>
            {subtitle}
          </Text>
        ) : null}
        {note ? (
          <Text variant="caption" muted style={line}>
            {note}
          </Text>
        ) : null}
      </View>
      <View
        testID={testID ? `${testID}-radio` : undefined}
        style={[
          styles.radio,
          { borderColor: selected ? tone.on : c.trackStrong, backgroundColor: selected ? tone.on : 'transparent' },
        ]}
      >
        {selected ? <Icon name="check" size={16} color={tone.ink} strokeWidth={3} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, minHeight: HIT + 16 },
  body: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
