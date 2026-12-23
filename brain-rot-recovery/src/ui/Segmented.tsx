import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { fontFamily, HIT, MAX_FONT_SCALE, useTheme } from '@/theme';

import { sizeForColumn } from './fit';
import { haptic } from './haptics';
import { Text } from './Text';

const PAD = 3;
const ITEM_PAD = 6;
const BORDER = 1.5;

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
  const { c, radius, type } = useTheme();
  // The selected item is marked by more than a fill: a 1.5 px accent outline (at least 3:1 against the
  // track, WCAG 1.4.11) and a heavier label.
  const mark = wellness ? c.wellness : c.primary;
  // At large text a word can be wider than its cell ("Syste / m"): all options then take the largest size at which every
  // option's widest word fits its cell, measured in the heavier selected weight so the size does not jump on selection.
  const [width, setWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const sys = Math.min(fontScale || 1, MAX_FONT_SCALE);
  const label = type('label');
  const size = Number(label.fontSize) * sys;
  const cell = (width - 2 * PAD - PAD * (options.length - 1)) / options.length - 2 * ITEM_PAD - 2 * BORDER;
  const fitted = width > 0 ? Math.min(...options.map((o) => sizeForColumn(o.label, size, cell, 'semibold'))) : size;
  const shrink = fitted < size ? { fontSize: fitted / sys, lineHeight: Math.round((Number(label.lineHeight) * fitted) / size) } : null;
  return (
    <View
      accessibilityRole="tablist"
      testID={testID}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.wrap, { backgroundColor: wellness ? c.wellnessSoft : c.surfaceAlt, borderRadius: radius.md }]}
    >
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
            <Text variant="label" color={active ? c.text : c.textMuted} center numberOfLines={2} style={[active ? { fontFamily: fontFamily.semibold } : null, shrink]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', padding: PAD, gap: PAD },
  // Long labels at the largest text size wrap to a second line instead of being cut off.
  item: { flex: 1, minHeight: HIT, alignItems: 'center', justifyContent: 'center', paddingHorizontal: ITEM_PAD, paddingVertical: 4, borderWidth: BORDER },
});
