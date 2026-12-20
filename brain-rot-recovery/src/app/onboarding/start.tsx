import { router } from 'expo-router';
import { View } from 'react-native';

import { ASSESSMENT_TASKS } from '@/core/assessment';
import { useT } from '@/i18n';
import { updateProfile, useApp } from '@/state/store';
import { useTheme } from '@/theme';
import { Button, Card, Header, SegmentRing, Screen, Text } from '@/ui';

/** First run, step 4: offer the starting check-in (optional). */
export default function StartStep() {
  const { t } = useT();
  const { c, space } = useTheme();
  const createdAt = useApp((s) => s.profile.createdAt);

  const finishOnboarding = () => updateProfile({ onboarded: true, createdAt: createdAt || Date.now() });

  return (
    <Screen
      header={<Header />}
      contentStyle={{ flexGrow: 1, justifyContent: 'center' }}
      footer={
        <View style={{ gap: space.sm }}>
          <Button
            label={t('onboarding.startAssessment')}
            icon="play"
            testID="onboarding-assess"
            onPress={() => {
              finishOnboarding();
              router.replace('/assessment');
            }}
          />
          <Button
            label={t('onboarding.skipAssessment')}
            variant="ghost"
            testID="onboarding-skip"
            onPress={() => {
              finishOnboarding();
              router.replace('/(tabs)');
            }}
          />
        </View>
      }
    >
      <View style={{ alignItems: 'center', paddingTop: space.xl }}>
        {/* One segment per check-in task, in its skill colour. */}
        <SegmentRing size={104} stroke={11} segments={ASSESSMENT_TASKS.map((task) => ({ color: c.skill[task.skill], done: true }))}>
          <Text variant="number" style={{ fontVariant: ['tabular-nums'] }}>
            {String(ASSESSMENT_TASKS.length)}
          </Text>
        </SegmentRing>
      </View>
      <Text variant="title" center accessibilityRole="header">
        {t('onboarding.assessmentTitle')}
      </Text>
      <Text muted center>
        {t('onboarding.assessmentBody')}
      </Text>
      <Card style={{ gap: space.sm }}>
        {ASSESSMENT_TASKS.map((task, i) => (
          <View key={task.gameId} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.skillSoft[task.skill], alignItems: 'center', justifyContent: 'center' }}>
              <Text variant="caption" color={c.skill[task.skill]}>
                {String(i + 1)}
              </Text>
            </View>
            <Text variant="label">{t(`skills.${task.skill}`)}</Text>
          </View>
        ))}
      </Card>
      <Text variant="caption" muted center>
        {t('onboarding.skipNote')}
      </Text>
    </Screen>
  );
}
