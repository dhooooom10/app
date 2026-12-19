import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { minutesOn } from '@/core/analytics';
import { CATALOG } from '@/core/catalog';
import { evaluateDaily, evaluateWeekly, type ChallengeStatus } from '@/core/challenges';
import { BONUS_XP } from '@/core/levels';
import { planProgress } from '@/core/plan';
import { useDerived, useToday } from '@/features/hooks';
import { getGame, isRegistered } from '@/games/registry';
import { challengeText } from '@/features/labels';
import { useT, type Translator } from '@/i18n';
import { ensurePlan, useApp } from '@/state/store';
import { useTheme } from '@/theme';
import { Button, Card, Icon, Pill, ProgressBar, ProgressRing, Screen, SectionTitle, Text } from '@/ui';

export default function TodayScreen() {
  const { t, pick } = useT();
  const { c, space, radius } = useTheme();
  const day = useToday();
  const d = useDerived(day);
  const plan = useApp((s) => s.plans[day]);
  const results = useApp((s) => s.results);
  const focusSessions = useApp((s) => s.focusSessions);
  const name = useApp((s) => s.profile.displayName);
  const goal = useApp((s) => s.settings.dailyGoalMinutes);
  const assessmentPending = useApp((s) => !s.profile.assessmentDone);

  useEffect(() => {
    if (!plan) ensurePlan(day);
  }, [plan, day]);

  const prog = plan ? planProgress(plan, results) : null;
  const minutesToday = minutesOn(results, day);
  const daily = evaluateDaily(day, results);
  const weekly = evaluateWeekly(day, results, focusSessions);
  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? 'home.morning' : hour < 18 ? 'home.afternoon' : 'home.evening');

  const openSlot = (i: number) => {
    if (!plan) return;
    router.push({ pathname: '/game/[id]', params: { id: plan.slots[i].gameId, context: 'training', slot: String(i) } });
  };

  return (
    <Screen edges={['top']} testID="screen-today">
      {/* Greeting */}
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text variant="caption" muted>
            {greeting}
          </Text>
          <Text variant="title" numberOfLines={1}>
            {name || t('common.appName')}
          </Text>
        </View>
        <View style={[styles.row, { gap: space.sm }]}>
          <Pill icon="flame" label={t('home.streak', { count: d.streak.current })} color={d.streak.current ? c.accent : c.textMuted} bg={d.streak.current ? c.accentSoft : c.surfaceAlt} />
        </View>
      </View>

      {/* Player level */}
      <Card onPress={() => router.push('/achievements')} accessibilityLabel={`${t('home.playerLevel', { n: d.level.level })}, ${t('profile.xpToNext', { n: d.level.levelSpan - d.level.intoLevel })}`} style={{ gap: space.sm }}>
        <View style={styles.row}>
          <Icon name="award" color={c.primary} />
          <Text variant="bodyStrong" style={{ flex: 1, marginHorizontal: space.sm }}>
            {t('home.playerLevel', { n: d.level.level })}
          </Text>
          <Text variant="caption" muted>
            {t('profile.xpToNext', { n: d.level.levelSpan - d.level.intoLevel })}
          </Text>
        </View>
        <ProgressBar value={d.level.progress} />
      </Card>

      {/* Daily plan */}
      <Card tone="primary" style={{ gap: space.md }} testID="today-plan">
        <View style={styles.row}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="heading" accessibilityRole="header">
              {t('home.todayPlan')}
            </Text>
            <Text variant="caption" muted>
              {prog && prog.next === null
                ? t('home.planDoneTitle')
                : t('home.planMinutes', { n: plan ? Math.round(plan.slots.reduce((a, s) => a + CATALOG[s.gameId].estSeconds, 0) / 60) : goal })}
            </Text>
          </View>
          <ProgressRing value={prog ? prog.completed / prog.total : 0} size={60} stroke={7}>
            <Text variant="label" style={{ writingDirection: 'ltr' }}>{prog ? `${prog.completed}/${prog.total}` : '–'}</Text>
          </ProgressRing>
        </View>

        {plan ? (
          <View style={{ gap: space.xs }}>
            {plan.slots.map((slot, i) => {
              const done = prog?.done[i] ?? false;
              const registered = isRegistered(slot.gameId);
              const label = registered ? pick(getGame(slot.gameId).strings).name : slot.gameId;
              return (
                <View key={i} style={[styles.row, { gap: space.sm, minHeight: 32 }]}>
                  <Icon name={done ? 'checkCircle' : 'circleDot'} size={20} color={done ? c.success : c.skill[slot.skill]} />
                  <Text variant="label" style={{ flex: 1, textDecorationLine: done ? 'line-through' : 'none' }} muted={done}>
                    {label}
                  </Text>
                  <Text variant="caption" color={c.skill[slot.skill]}>
                    {t(`skills.${slot.skill}`)}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}

        {prog && prog.next !== null ? (
          <View style={{ gap: space.sm }}>
            <Button
              label={prog.completed === 0 ? t('home.startTraining') : t('home.continueTraining')}
              icon="play"
              onPress={() => openSlot(prog.next as number)}
              testID="today-start"
            />
            <Button label={t('home.viewPlan')} variant="ghost" size="md" onPress={() => router.push('/training')} testID="today-view-plan" />
          </View>
        ) : prog ? (
          <View style={[styles.row, { gap: space.sm, backgroundColor: c.surface, borderRadius: radius.md, padding: space.md }]}>
            <Icon name="coffee" color={c.primary} />
            <Text variant="caption" style={{ flex: 1 }}>
              {t('home.planDoneBody')}
            </Text>
          </View>
        ) : null}
      </Card>

      {minutesToday >= goal ? (
        <Card tone="accent" style={[styles.row, { gap: space.md }]}>
          <Icon name="coffee" color={c.accent} />
          <Text variant="label" style={{ flex: 1 }}>
            {t('home.goalReached')}
          </Text>
        </Card>
      ) : null}

      {assessmentPending ? (
        <Card onPress={() => router.push('/assessment')} style={[styles.row, { gap: space.md }]} accessibilityLabel={t('profile.takeCheckin')} testID="today-checkin">
          <Icon name="gauge" color={c.primary} />
          <View style={{ flex: 1 }}>
            <Text variant="label">{t('profile.takeCheckin')}</Text>
            <Text variant="caption" muted>
              {t('home.checkinBody')}
            </Text>
          </View>
          <Icon name="chevronRight" color={c.textMuted} />
        </Card>
      ) : null}

      {/* Challenges */}
      <SectionTitle>{t('home.dailyChallenge')}</SectionTitle>
      <ChallengeCard status={daily} reward={BONUS_XP.dailyChallenge} t={t} />
      <SectionTitle>{t('home.weeklyChallenges')}</SectionTitle>
      <View style={{ gap: space.sm }}>
        {weekly.map((w) => (
          <ChallengeCard key={w.id} status={w} reward={BONUS_XP.weeklyChallenge} t={t} />
        ))}
      </View>

      {/* Warm-up */}
      <Card onPress={() => router.push('/warmup')} style={[styles.row, { gap: space.md }]} accessibilityLabel={t('home.warmupTitle')} testID="today-warmup">
        <View style={{ backgroundColor: c.skillSoft.deep, borderRadius: radius.md, padding: space.sm }}>
          <Icon name="wind" color={c.skill.deep} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="label">{t('home.warmupTitle')}</Text>
          <Text variant="caption" muted>
            {t('home.warmupBody')}
          </Text>
        </View>
        <Icon name="chevronRight" color={c.textMuted} />
      </Card>

      {d.streak.atRisk ? (
        <Text variant="caption" muted center>
          {t('home.restDayOk')}
        </Text>
      ) : null}
      <Text variant="caption" muted center>
        {t('common.disclaimer')}
      </Text>
    </Screen>
  );
}

function ChallengeCard({ status, reward, t }: { status: ChallengeStatus; reward: number; t: Translator['t'] }) {
  const { c, space } = useTheme();
  const text = challengeText(status, t);
  return (
    <Card style={{ gap: space.sm }} accessibilityLabel={text}>
      <View style={styles.row}>
        <Icon name={status.done ? 'checkCircle' : 'target'} color={status.done ? c.success : c.accent} />
        <Text variant="label" style={{ flex: 1, marginHorizontal: space.sm }}>
          {text}
        </Text>
        <Text variant="caption" color={status.done ? c.success : c.textMuted}>
          {status.done ? t('challenges.completed') : t('challenges.reward', { n: reward })}
        </Text>
      </View>
      {status.target > 1 ? (
        <View style={[styles.row, { gap: space.sm }]}>
          <View style={{ flex: 1 }}>
            <ProgressBar value={status.current / status.target} color={status.done ? c.success : c.accent} height={6} />
          </View>
          <Text variant="caption" muted style={{ writingDirection: 'ltr' }}>{`${Math.min(status.current, status.target)}/${status.target}`}</Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
