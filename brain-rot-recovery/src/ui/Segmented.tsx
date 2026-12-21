import { Pressable, StyleSheet, View } from 'react-native';

import { fontFamily, HIT, useTheme } from '@/theme';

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
  // The selected item is marked by more than a fill: a 1.5 px accent outline (at least 3:1 against the
  // track, WCAG 1.4.11) and a heavier label.
  const mark = wellness ? c.wellness : c.primary;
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
            style={[styles.item, { borderRadius: radius.sm, backgroundColor: active ? c.surface : 'transparent', borderColor: active ? mark : 'transparent' }]}
          >
            <Text variant="label" color={active ? c.text : c.textMuted} center numberOfLines={2} style={active ? { fontFamily: fontFamily.semibold } : undefined}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', padding: 3, gap: 3 },
  // Long labels at the largest text size wrap to a second line instead of being cut off.
  item: { flex: 1, minHeight: HIT, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 4, borderWidth: 1.5 },
});
