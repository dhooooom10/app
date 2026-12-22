import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { minutesOn } from '@/core/analytics';
import { useToday } from '@/features/hooks';
import { ensurePermission, openSystemSettings, syncReminders } from '@/features/notifications';
import { useT, type TKey } from '@/i18n';
import type { ReminderPref, Settings } from '@/state/models';
import { updateSettings, useApp } from '@/state/store';
import { HIT, useTheme } from '@/theme';
import { Button, Card, haptic, Icon, ProgressBar, Screen, SectionTitle, Segmented, Text, ToggleRow, WellnessMark, type IconName } from '@/ui';

const TIPS: { key: TKey; icon: IconName }[] = [
  { key: 'wellness.tips.notifications', icon: 'bellOff' },
  { key: 'wellness.tips.faceDown', icon: 'phone' },
  { key: 'wellness.tips.oneTask', icon: 'list' },
  { key: 'wellness.tips.tabs', icon: 'copy' },
  { key: 'wellness.tips.water', icon: 'droplet' },
];

/** Digital wellness: daily goal, focus sessions, warm-up, optional reminders and tips. */
export default function WellnessScreen() {
  const { t } = useT();
  const { c, space, radius, reduceMotion } = useTheme();
  const day = useToday();
  // Settings > Notifications opens this tab at the reminders (they are the last block), not at the top.
  const { section, at } = useLocalSearchParams<{ section?: string; at?: string }>();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [remindersY, setRemindersY] = useState<number | null>(null);
  const handled = useRef<string | null>(null);
  useEffect(() => {
    const key = `${section}:${at}`;
    if (section !== 'reminders' || remindersY === null || handled.current === key) return;
    handled.current = key;
    scrollRef.current?.scrollTo({ y: Math.max(0, remindersY - space.lg), animated: !reduceMotion });
  }, [section, at, remindersY, reduceMotion, space.lg]);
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
    <Screen edges={['top']} bg={c.wellnessBg} testID="screen-wellness" scrollRef={scrollRef}>
      <View style={{ gap: space.xs }}>
        <Text variant="title" accessibilityRole="header">
          {t('wellness.title')}
        </Text>
        <Text muted>{t('wellness.intro')}</Text>
      </View>

      {/* Breathing warm-up: the calm centre of this tab. */}
      <View style={[styles.panel, { backgroundColor: c.wellnessSoft, borderRadius: radius.lg, padding: space.lg, gap: space.md }]}>
        <View style={[styles.row, { gap: space.md }]}>
          <WellnessMark kind="breath" size={52} color={c.wellness} />
          <View style={styles.flex}>
            <Text variant="heading">{t('wellness.warmupTitle')}</Text>
            <Text variant="caption" muted>
              {t('warmup.rhythm')}
            </Text>
          </View>
        </View>
        <Text>{t('wellness.warmupBody')}</Text>
        <Button label={t('wellness.warmupStart')} wellness onPress={() => router.push('/warmup')} testID="wellness-warmup" />
      </View>

      {/* Focus session for real-world work. */}
      <View style={[styles.panel, { backgroundColor: c.wellnessSoft, borderRadius: radius.lg, padding: space.lg, gap: space.md }]}>
        <View style={[styles.row, { gap: space.md }]}>
          <WellnessMark kind="focus" size={52} color={c.wellness} />
          <View style={styles.flex}>
            <Text variant="heading">{t('wellness.focusTitle')}</Text>
            <Text variant="caption" muted style={styles.nums}>
              {t('wellness.focusToday', { n: focusToday })}
            </Text>
          </View>
        </View>
        <Text>{t('wellness.focusBody')}</Text>
        <Button label={t('wellness.focusStart')} variant="ghost" wellness icon="timer" onPress={() => router.push('/focus-session')} testID="wellness-focus" />
      </View>

      {/* Daily goal: time inside this app only. */}
      <View style={{ gap: space.sm }}>
        <SectionTitle>{t('wellness.goal')}</SectionTitle>
        <Segmented
          wellness
          options={[10, 15, 20].map((n) => ({ value: n as 10 | 15 | 20, label: t('wellness.goalOption', { count: n }) }))}
          value={settings.dailyGoalMinutes}
          onChange={(v) => {
            updateSettings({ dailyGoalMinutes: v });
            syncReminders().catch(() => {});
          }}
          testID="wellness-goal"
        />
        <ProgressBar value={minutes / settings.dailyGoalMinutes} color={c.wellness} track={c.wellnessSoft} />
        <Text variant="caption" muted style={styles.nums}>
          {t('wellness.goalUsage', { min: Math.round(minutes), goal: settings.dailyGoalMinutes })}
        </Text>
        {minutes >= settings.dailyGoalMinutes ? (
          <Text variant="caption" color={c.wellness}>
            {t('wellness.goalDone')}
          </Text>
        ) : null}
      </View>

      {/* A screen break, offered without pressure. */}
      <View style={[styles.row, { gap: space.md, paddingVertical: space.sm }]}>
        <WellnessMark kind="rest" size={40} color={c.wellness} />
        <View style={[styles.flex, { gap: 2 }]}>
          <Text variant="bodyStrong">{t('wellness.breakTitle')}</Text>
          <Text muted>{t('wellness.breakBody')}</Text>
        </View>
      </View>

      {/* Tips */}
      <View>
        <SectionTitle>{t('wellness.tipsTitle')}</SectionTitle>
        {TIPS.map((tip, i) => (
          <View
            key={tip.key}
            style={[
              styles.row,
              { gap: space.md, paddingVertical: space.md, borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth, borderTopColor: c.border },
            ]}
          >
            <Icon name={tip.icon} size={20} color={c.wellness} physical />
            <Text style={styles.flex}>{t(tip.key)}</Text>
          </View>
        ))}
      </View>

      {/* Reminders */}
      <View testID="wellness-reminders" style={{ gap: space.lg }} onLayout={(e) => setRemindersY(e.nativeEvent.layout.y)}>
        <SectionTitle>{t('wellness.remindersTitle')}</SectionTitle>
        <Card tone="wellness" style={{ gap: space.xs }}>
          <Text variant="caption" muted>
            {t('wellness.remindersBody')}
          </Text>
          <ToggleRow
            wellness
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
            wellness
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
      </View>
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
  flex: { flex: 1 },
  panel: { alignSelf: 'stretch' },
  nums: { fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: { width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center' },
});
