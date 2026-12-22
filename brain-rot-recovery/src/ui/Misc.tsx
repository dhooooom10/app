import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export function Pill({ label, color, bg, icon, testID }: { label: string; color?: string; bg?: string; icon?: IconName; testID?: string }) {
  const { c, radius } = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: bg ?? c.surfaceAlt, borderRadius: radius.pill }]} testID={testID}>
      {icon ? <Icon name={icon} size={16} color={color ?? c.textMuted} /> : null}
      <Text variant="caption" color={color ?? c.textMuted} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function SectionTitle({ children, action }: { children: string; action?: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="heading" accessibilityRole="header" style={{ flex: 1 }}>
        {children}
      </Text>
      {action}
    </View>
  );
}

/** `art` (a drawn, decorative visual) replaces the icon when a screen has one. */
export function EmptyState({ icon, art, title, body, action }: { icon?: IconName; art?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  const { c, space } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.xl }}>
      {art ? (
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ marginBottom: space.sm }}>
          {art}
        </View>
      ) : icon ? (
        <Icon name={icon} size={36} color={c.textMuted} />
      ) : null}
      <Text variant="bodyStrong" center>
        {title}
      </Text>
      {body ? (
        <Text muted center>
          {body}
        </Text>
      ) : null}
      {action}
    </View>
  );
}

/** Cross-platform confirmation dialog (Alert is a no-op on web, so we render our own). */
export function ConfirmDialog({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel,
  destructive,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { c, radius, space } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <Pressable style={[styles.backdrop, { backgroundColor: c.overlay }]} onPress={onCancel} accessibilityLabel={cancelLabel}>
        <Pressable
          accessibilityViewIsModal
          style={[styles.dialog, { backgroundColor: c.surface, borderRadius: radius.lg, padding: space.xl, gap: space.md }]}
          onPress={() => {}}
        >
          <Text variant="heading" accessibilityRole="header">
            {title}
          </Text>
          {body ? <Text muted>{body}</Text> : null}
          <View style={{ gap: space.sm, marginTop: space.sm }}>
            <Button label={confirmLabel} variant={destructive ? 'danger' : 'primary'} onPress={onConfirm} testID="dialog-confirm" />
            <Button label={cancelLabel} variant="secondary" onPress={onCancel} testID="dialog-cancel" />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  section: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  backdrop: { flex: 1, justifyContent: 'center', padding: 24 },
  dialog: { maxWidth: 440, width: '100%', alignSelf: 'center' },
});
