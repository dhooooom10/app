import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { HIT, useTheme } from '@/theme';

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

export function ToggleRow({ title, subtitle, icon, value, onChange, testID }: { title: string; subtitle?: string; icon?: IconName; value: boolean; onChange: (v: boolean) => void; testID?: string }) {
  const { c } = useTheme();
  return (
    <ListItem
      title={title}
      subtitle={subtitle}
      icon={icon}
      chevron={false}
      right={
        <Switch
          testID={testID}
          accessibilityLabel={title}
          value={value}
          onValueChange={(v) => {
            haptic.tap();
            onChange(v);
          }}
          trackColor={{ true: c.primary, false: c.border }}
          thumbColor={c.surface}
          ios_backgroundColor={c.border}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: HIT },
  icon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
});
