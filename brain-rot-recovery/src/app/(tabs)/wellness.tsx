import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { minutesOn } from '@/core/analytics';
import { useToday } from '@/features/hooks';
import { syncReminders } from '@/features/notifications';
import { RemindersCard } from '@/features/RemindersCard';
import { useT, type TKey } from '@/i18n';
import { updateSettings, useApp } from '@/state/store';
import { useTheme } from '@/theme';
import { Button, Icon, ProgressBar, Screen, SectionTitle, Segmented, Text, WellnessMark, type IconName } from '@/ui';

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
  const { c, space, radius } = useTheme();
  const day = useToday();
  const settings = useApp((s) => s.settings);
  const results = useApp((s) => s.results);
  const focusSessions = useApp((s) => s.focusSessions);

  const minutes = minutesOn(results, day);
  const focusToday = Math.floor(focusSessions.filter((f) => f.localDate === day).reduce((a, f) => a + f.actualMs, 0) / 60000);

  return (
    <Screen edges={['top']} bg={c.wellnessBg} testID="screen-wellness">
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
            {/* Icons sit in a 40-wide column, like the break mark above, so all the text on this screen starts at one edge. */}
            <View style={styles.tipIcon}>
              <Icon name={tip.icon} size={20} color={c.wellness} physical />
            </View>
            <Text style={styles.flex}>{t(tip.key)}</Text>
          </View>
        ))}
      </View>

      {/* Reminders */}
      <View testID="wellness-reminders" style={{ gap: space.lg }}>
        <SectionTitle>{t('wellness.remindersTitle')}</SectionTitle>
        <RemindersCard />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  panel: { alignSelf: 'stretch' },
  nums: { fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center' },
  tipIcon: { width: 40, alignItems: 'center' },
});
