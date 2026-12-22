import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { ASSESSMENT_LEVEL, ASSESSMENT_TASKS, band, baselineLevel } from '@/core/assessment';
import type { ResultRecord, Skill } from '@/core/types';
import { GameShell } from '@/games/GameShell';
import { isRegistered } from '@/games/registry';
import { useT } from '@/i18n';
import { updateProfile, useApp } from '@/state/store';
import { useTheme } from '@/theme';
import { Button, Card, Icon, Pill, ProgressBar, Screen, Text } from '@/ui';

interface TaskResult {
  skill: Skill;
  performance: number;
  level: number;
  startLevel: number;
}

/**
 * Starting check-in: one short task per skill. Each finished task is saved
 * immediately, so the check-in resumes where it stopped if the app is closed.
 */
export default function AssessmentScreen() {
  const { t } = useT();
  const startedAt = useApp((s) => s.profile.assessmentStartedAt);
  const ageGroup = useApp((s) => s.profile.ageGroup) ?? 'adult';
  const results = useApp((s) => s.results);
  const [finished, setFinished] = useState<TaskResult[] | null>(null);

  const tasks = useMemo(() => ASSESSMENT_TASKS.filter((task) => isRegistered(task.gameId)), []);
  const level = ASSESSMENT_LEVEL[ageGroup];

  useEffect(() => {
    if (startedAt === null && !finished) updateProfile({ assessmentStartedAt: Date.now() });
  }, [startedAt, finished]);

  const session = useMemo(
    () => (startedAt === null ? [] : results.filter((r) => r.context === 'assessment' && r.playedAt >= startedAt)),
    [results, startedAt],
  );
  const doneIds = new Set(session.map((r) => r.gameId));
  const index = tasks.findIndex((task) => !doneIds.has(task.gameId));

  if (finished) return <AssessmentResults items={finished} />;
  if (startedAt === null || index === -1) return null;

  const task = tasks[index];
  return (
    <GameShell
      key={task.gameId}
      gameId={task.gameId}
      level={level}
      context="assessment"
      short
      eyebrow={`${t('assessment.title')} · ${t('assessment.step', { n: index + 1, total: tasks.length })}`}
      onExit={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
      onComplete={() => {
        if (index < tasks.length - 1) return; // next task renders from the saved results
        const latest = useApp.getState().results.filter((r) => r.context === 'assessment' && r.playedAt >= startedAt);
        const items = summarize(tasks.map((x) => x.gameId), latest);
        const profile = useApp.getState().profile;
        const baselineLevels = { ...profile.baselineLevels };
        for (const it of items) baselineLevels[it.skill] = it.startLevel;
        updateProfile({ assessmentDone: true, baselineLevels, assessmentStartedAt: null });
        setFinished(items);
      }}
    />
  );
}

function summarize(gameIds: string[], session: ResultRecord[]): TaskResult[] {
  const out: TaskResult[] = [];
  for (const id of gameIds) {
    const r = [...session].reverse().find((x) => x.gameId === id);
    if (!r) continue;
    out.push({ skill: r.skill, performance: r.performance, level: r.level, startLevel: baselineLevel(r.level, r.performance) });
  }
  return out;
}

function AssessmentResults({ items }: { items: TaskResult[] }) {
  const { t } = useT();
  const { c, space } = useTheme();
  return (
    <Screen
      testID="assessment-results"
      footer={<Button label={t('assessment.goHome')} onPress={() => router.replace('/(tabs)')} iconAfter="arrowRight" testID="assessment-home" />}
    >
      <View style={{ alignItems: 'center', gap: space.md, paddingTop: space.lg }}>
        <Icon name="checkCircle" size={48} color={c.primary} />
        <Text variant="title" center accessibilityRole="header">
          {t('assessment.resultsTitle')}
        </Text>
        <Text muted center>
          {t('assessment.resultsSubtitle')}
        </Text>
      </View>
      <Card style={{ gap: space.lg }}>
        {/* Rows can share a starting level while their bars differ, so say what a bar is. */}
        <Text variant="caption" muted testID="assessment-bars-note">
          {t('assessment.barsNote')}
        </Text>
        {items.map((it) => {
          const b = band(it.performance);
          return (
            <View key={it.skill} style={{ gap: space.xs }} accessible accessibilityLabel={`${t(`skills.${it.skill}`)}: ${t(`assessment.${b}`)}, ${t('assessment.startLevel', { n: it.startLevel })}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Text variant="label" style={{ flex: 1 }}>
                  {t(`skills.${it.skill}`)}
                </Text>
                <Pill label={t(`assessment.${b}`)} color={c.skill[it.skill]} bg={c.skillSoft[it.skill]} />
              </View>
              <ProgressBar value={it.performance} color={c.skill[it.skill]} />
              <Text variant="caption" muted>
                {t('assessment.startLevel', { n: it.startLevel })}
              </Text>
            </View>
          );
        })}
      </Card>
      <Text variant="bodyStrong" center>
        {t('assessment.planReady')}
      </Text>
      <Text variant="caption" muted center>
        {t('common.disclaimer')}
      </Text>
    </Screen>
  );
}
