import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { minutesOn } from '@/core/analytics';
import { useToday } from '@/features/hooks';
import { ensurePermission, openSystemSettings, syncReminders } from '@/features/notifications';
import { useT, type TKey } from '@/i18n';
import type { ReminderPref, Settings } from '@/state/models';
import { updateSettings, useApp } from '@/state/store';
import { HIT, useTheme } from '@/theme';
import { Button, Card, haptic, Icon, ProgressBar, Screen, SectionTitle, Segmented, Text, ToggleRow, type IconName } from '@/ui';

const TIPS: { key: TKey; icon: IconName }[] = [
  { key: 'wellness.tips.notifications', icon: 'bellOff' },
  { key: 'wellness.tips.faceDown', icon: 'phone' },
  { key: 'wellness.tips.oneTask', icon: 'list' },
  { key: 'wellness.tips.tabs', icon: 'close' },
  { key: 'wellness.tips.water', icon: 'coffee' },
];

/** Digital wellness: daily goal, focus sessions, warm-up, optional reminders and tips. */
export default function WellnessScreen() {
  const { t } = useT();
  const { c, space, radius } = useTheme();
  const day = useToday();
  const settings = useApp((s) => s.settings);
  const results = useApp((s) => s.results);
  const focusSessions = useApp((s) => s.focusSessions);
  const [blocked, setBlocked] = useState(false);

  const minutes = minutesOn(results, day);
  const focusToday = Math.floor(focusSessions.filter((f) => f.localDate === day).reduce((a, f) => a + f.actualMs, 0) / 60000);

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
    <Screen edges={['top']} testID="screen-wellness">
      <Text variant="title" accessibilityRole="header">
        {t('wellness.title')}
      </Text>
      <Text muted>{t('wellness.intro')}</Text>

      {/* Daily goal */}
      <Card style={{ gap: space.md }}>
        <Text variant="label">{t('wellness.goal')}</Text>
        <Segmented
          options={[10, 15, 20].map((n) => ({ value: n as 10 | 15 | 20, label: t('common.minutesShort', { n }) }))}
          value={settings.dailyGoalMinutes}
          onChange={(v) => {
            updateSettings({ dailyGoalMinutes: v });
            syncReminders().catch(() => {});
          }}
          testID="wellness-goal"
        />
        <ProgressBar value={minutes / settings.dailyGoalMinutes} color={minutes >= settings.dailyGoalMinutes ? c.success : c.primary} />
        <Text variant="caption" muted>
          {t('wellness.goalUsage', { min: Math.round(minutes), goal: settings.dailyGoalMinutes })}
        </Text>
        {minutes >= settings.dailyGoalMinutes ? (
          <Text variant="caption" color={c.success}>
            {t('wellness.goalDone')}
          </Text>
        ) : null}
      </Card>

      {/* Focus session */}
      <Card tone="primary" style={{ gap: space.sm }}>
        <View style={[styles.row, { gap: space.md }]}>
          <Icon name="timer" color={c.primary} size={28} />
          <View style={{ flex: 1 }}>
            <Text variant="heading">{t('wellness.focusTitle')}</Text>
            <Text variant="caption" muted>
              {t('wellness.focusToday', { n: focusToday })}
            </Text>
          </View>
        </View>
        <Text>{t('wellness.focusBody')}</Text>
        <Button label={t('wellness.focusStart')} icon="play" onPress={() => router.push('/focus-session')} testID="wellness-focus" />
      </Card>

      {/* Warm-up */}
      <Card style={{ gap: space.sm }}>
        <View style={[styles.row, { gap: space.md }]}>
          <Icon name="wind" color={c.skill.deep} size={28} />
          <Text variant="heading" style={{ flex: 1 }}>
            {t('wellness.warmupTitle')}
          </Text>
        </View>
        <Text muted>{t('wellness.warmupBody')}</Text>
        <Button label={t('wellness.warmupStart')} variant="secondary" icon="wind" onPress={() => router.push('/warmup')} testID="wellness-warmup" />
      </Card>

      {/* Tips */}
      <SectionTitle>{t('wellness.tipsTitle')}</SectionTitle>
      <Card style={{ gap: space.md }}>
        {TIPS.map((tip) => (
          <View key={tip.key} style={[styles.row, { gap: space.md }]}>
            <View style={{ backgroundColor: c.surfaceAlt, borderRadius: radius.sm, padding: 6 }}>
              <Icon name={tip.icon} size={18} color={c.primary} physical />
            </View>
            <Text style={{ flex: 1 }}>{t(tip.key)}</Text>
          </View>
        ))}
      </Card>

      <Card tone="accent" style={{ gap: space.xs }}>
        <Text variant="bodyStrong">{t('wellness.breakTitle')}</Text>
        <Text>{t('wellness.breakBody')}</Text>
      </Card>

      {/* Reminders */}
      <SectionTitle>{t('wellness.remindersTitle')}</SectionTitle>
      <Card style={{ gap: space.xs }}>
        <Text variant="caption" muted>
          {t('wellness.remindersBody')}
        </Text>
        <ToggleRow
          icon="bell"
          title={t('wellness.trainingReminder')}
          value={settings.trainingReminder.enabled}
          onChange={(v) => setReminder('trainingReminder', { enabled: v })}
          testID="reminder-training"
        />
        {settings.trainingReminder.enabled ? (
          <TimeStepper pref={settings.trainingReminder} onChange={(h, m) => setReminder('trainingReminder', { hour: h, minute: m })} />
        ) : null}
        <ToggleRow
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
            <Text variant="caption" color={c.danger}>
              {t('wellness.permissionDenied')}
            </Text>
            <Button label={t('wellness.openSettings')} size="md" variant="secondary" onPress={openSystemSettings} />
          </View>
        ) : null}
      </Card>
    </Screen>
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
  row: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: { width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center' },
});
