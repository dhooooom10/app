import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ensurePermission, openSystemSettings, syncReminders } from '@/features/notifications';
import { useT } from '@/i18n';
import type { ReminderPref, Settings } from '@/state/models';
import { updateSettings, useApp } from '@/state/store';
import { HIT, useTheme } from '@/theme';
import { Button, Card, haptic, Icon, Text, ToggleRow, type IconName } from '@/ui';

/**
 * The two optional reminders (training, screen break) with their times. Shown in Digital Wellness and on its own
 * screen from Settings > Notifications, so both places change the same settings.
 */
export function RemindersCard({ inSettings = false }: { inSettings?: boolean }) {
  // In Settings it uses the Settings card and switch colours, as the other Settings cards do.
  const wellness = !inSettings;
  const { t } = useT();
  const { c, space } = useTheme();
  const settings = useApp((s) => s.settings);
  const [blocked, setBlocked] = useState(false);

  const setReminder = async (key: 'trainingReminder' | 'screenBreakReminder', patch: Partial<ReminderPref>) => {
    const next = { ...settings[key], ...patch };
    if (patch.enabled) {
      const perm = await ensurePermission();
      if (perm === 'denied') {
        setBlocked(true);
        return;
      }
    }
    setBlocked(false);
    updateSettings({ [key]: next } as Partial<Settings>);
    await syncReminders().catch(() => {});
  };

  return (
    <Card tone={wellness ? 'wellness' : 'surface'} style={{ gap: space.xs }} testID="reminders-card">
      <Text variant="caption" muted>
        {t('wellness.remindersBody')}
      </Text>
      <ToggleRow
        wellness={wellness}
        icon="bell"
        title={t('wellness.trainingReminder')}
        subtitle={t('wellness.trainingReminderBody')}
        value={settings.trainingReminder.enabled}
        onChange={(v) => setReminder('trainingReminder', { enabled: v })}
        testID="reminder-training"
      />
      {settings.trainingReminder.enabled ? (
        <TimeStepper pref={settings.trainingReminder} onChange={(h, m) => setReminder('trainingReminder', { hour: h, minute: m })} />
      ) : null}
      <ToggleRow
        wellness={wellness}
        icon="moon"
        title={t('wellness.breakReminder')}
        subtitle={t('wellness.breakReminderBody')}
        value={settings.screenBreakReminder.enabled}
        onChange={(v) => setReminder('screenBreakReminder', { enabled: v })}
        testID="reminder-break"
      />
      {settings.screenBreakReminder.enabled ? (
        <TimeStepper pref={settings.screenBreakReminder} onChange={(h, m) => setReminder('screenBreakReminder', { hour: h, minute: m })} />
      ) : null}
      {blocked ? (
        <View style={{ gap: space.sm, paddingTop: space.sm }}>
          <View style={[styles.row, { gap: space.sm }]}>
            <Icon name="info" size={18} color={c.textMuted} />
            <Text variant="caption" style={styles.flex}>
              {t('wellness.permissionDenied')}
            </Text>
          </View>
          <Button label={t('wellness.openSettings')} size="md" variant="secondary" onPress={openSystemSettings} />
        </View>
      ) : null}
    </Card>
  );
}

/** Time picker without extra dependencies: 15-minute steps. */
function TimeStepper({ pref, onChange }: { pref: ReminderPref; onChange: (hour: number, minute: number) => void }) {
  const { t } = useT();
  const { c, space, radius } = useTheme();
  const total = pref.hour * 60 + pref.minute;
  const shift = (delta: number) => {
    const v = (total + delta + 24 * 60) % (24 * 60);
    onChange(Math.floor(v / 60), v % 60);
  };
  const label = `${String(pref.hour).padStart(2, '0')}:${String(pref.minute).padStart(2, '0')}`;
  const btn = (icon: IconName, delta: number, a11y: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={() => {
        haptic.tap();
        shift(delta);
      }}
      style={[styles.stepBtn, { backgroundColor: c.surfaceAlt, borderRadius: radius.md }]}
    >
      <Icon name={icon} />
    </Pressable>
  );
  return (
    <View style={[styles.row, { gap: space.md, paddingBottom: space.sm, justifyContent: 'center' }]} accessible={false}>
      <Text variant="caption" muted>
        {t('wellness.time')}
      </Text>
      {btn('minus', -15, t('wellness.earlier'))}
      <Text variant="number" style={{ writingDirection: 'ltr', minWidth: 80, textAlign: 'center' }} accessibilityLiveRegion="polite">
        {label}
      </Text>
      {btn('plus', 15, t('wellness.later'))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: { width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center' },
});
