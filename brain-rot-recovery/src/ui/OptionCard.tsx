import { Pressable, StyleSheet, View } from 'react-native';

import { HIT, useTheme } from '@/theme';

import { haptic } from './haptics';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

/** A large single-choice option (radio semantics). */
export function OptionCard({
  title,
  subtitle,
  note,
  icon,
  selected,
  onPress,
  testID,
}: {
  title: string;
  subtitle?: string;
  note?: string;
  icon?: IconName;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}) {
  const { c, radius, space } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={[title, subtitle, note].filter(Boolean).join('، ')}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.card,
        {
          borderRadius: radius.lg,
          padding: space.lg,
          gap: space.md,
          backgroundColor: selected ? c.primarySoft : c.surface,
          borderColor: selected ? c.primary : c.border,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      {icon ? <Icon name={icon} color={selected ? c.primary : c.textMuted} size={26} /> : null}
      <View style={styles.body}>
        <Text variant="bodyStrong">{title}</Text>
        {subtitle ? (
          <Text variant="caption" muted>
            {subtitle}
          </Text>
        ) : null}
        {note ? (
          <Text variant="caption" muted>
            {note}
          </Text>
        ) : null}
      </View>
      <View
        style={[
          styles.radio,
          { borderColor: selected ? c.primary : c.border, backgroundColor: selected ? c.primary : 'transparent' },
        ]}
      >
        {selected ? <Icon name="check" size={16} color={c.onPrimary} strokeWidth={3} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, minHeight: HIT + 16 },
  body: { flex: 1, gap: 2 },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
