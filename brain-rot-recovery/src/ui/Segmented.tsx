import { Pressable, StyleSheet, View } from 'react-native';

import { HIT, useTheme } from '@/theme';

import { haptic } from './haptics';
import { Text } from './Text';

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  testID,
  wellness,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  testID?: string;
  /** Cool track for the Digital Wellness surfaces. */
  wellness?: boolean;
}) {
  const { c, radius } = useTheme();
  return (
    <View accessibilityRole="tablist" testID={testID} style={[styles.wrap, { backgroundColor: wellness ? c.wellnessSoft : c.surfaceAlt, borderRadius: radius.md }]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={o.label}
            onPress={() => {
              haptic.tap();
              onChange(o.value);
            }}
            style={[styles.item, { borderRadius: radius.sm, backgroundColor: active ? c.surface : 'transparent' }]}
          >
            <Text variant="label" color={active ? c.text : c.textMuted} center numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', padding: 4, gap: 4 },
  item: { flex: 1, minHeight: HIT - 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
});
