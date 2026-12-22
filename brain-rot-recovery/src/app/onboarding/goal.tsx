import { router } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import type { Skill } from '@/core/types';
import { useT, type TKey } from '@/i18n';
import type { TrainingGoal } from '@/state/models';
import { updateProfile, useApp } from '@/state/store';
import { HIT, useTheme } from '@/theme';
import { Button, CategoryGlyph, CategoryPattern, Header, haptic, Icon, PressableScale, Screen, Text } from '@/ui';

const GOALS: { id: TrainingGoal; skill: Skill; title: TKey; body: TKey }[] = [
  { id: 'focus', skill: 'focus', title: 'onboarding.goalFocus', body: 'onboarding.goalFocusBody' },
  { id: 'memory', skill: 'memory', title: 'onboarding.goalMemory', body: 'onboarding.goalMemoryBody' },
  { id: 'calm', skill: 'deep', title: 'onboarding.goalCalm', body: 'onboarding.goalCalmBody' },
];

/** First run, step 3: what to work on. Only shapes the daily suggestion; every game stays open. */
export default function GoalStep() {
  const { t } = useT();
  const { space } = useTheme();
  const saved = useApp((s) => s.profile.goal);
  const [goal, setGoal] = useState<TrainingGoal | null>(saved);
  // Short phones: tighter cards, so all three goals sit above Continue without scrolling.
  const compact = useWindowDimensions().height < 700;

  const go = (value: TrainingGoal | null) => {
    updateProfile({ goal: value });
    router.push('/onboarding/age');
  };

  return (
    <Screen
      header={<Header />}
      footer={
        <View style={{ gap: space.sm }}>
          {!goal ? (
            <Text variant="caption" muted center testID="onboarding-goal-hint">
              {t('onboarding.goalChoose')}
            </Text>
          ) : null}
          <Button label={t('common.continue')} onPress={() => go(goal)} disabled={!goal} iconAfter="arrowRight" testID="onboarding-goal-next" />
          <Button label={t('common.skip')} variant="ghost" onPress={() => go(null)} testID="onboarding-goal-skip" />
        </View>
      }
    >
      <View style={{ gap: space.sm }}>
        <Text variant="title" accessibilityRole="header">
          {t('onboarding.goalTitle')}
        </Text>
        <Text muted>{t('onboarding.goalSubtitle')}</Text>
      </View>
      <View style={{ gap: compact ? space.sm : space.md }} accessibilityRole="radiogroup">
        {GOALS.map((g) => (
          <GoalOption
            key={g.id}
            skill={g.skill}
            title={t(g.title)}
            body={t(g.body)}
            selected={goal === g.id}
            onPress={() => setGoal(g.id)}
            compact={compact}
            testID={`goal-${g.id}`}
          />
        ))}
      </View>
    </Screen>
  );
}

function GoalOption({
  skill,
  title,
  body,
  selected,
  onPress,
  compact,
  testID,
}: {
  skill: Skill;
  title: string;
  body: string;
  selected: boolean;
  onPress: () => void;
  compact: boolean;
  testID: string;
}) {
  const { c, space, radius } = useTheme();
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${title}، ${body}`}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      scaleTo={0.985}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: compact ? space.md : space.lg,
        padding: space.md,
        paddingVertical: compact ? space.sm : space.md,
        minHeight: compact ? HIT + 24 : HIT + 40,
        borderRadius: radius.lg,
        // Same selection language as OptionCard (age step, settings): teal outline and tint, a constant border width.
        borderWidth: 2,
        borderColor: selected ? c.primary : c.border,
        backgroundColor: selected ? c.primarySoft : c.surface,
      }}
    >
      <View
        style={{ width: compact ? 52 : 64, height: compact ? 52 : 64, borderRadius: radius.md, backgroundColor: c.skillBlock[skill], alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
        accessible={false}
      >
        <CategoryPattern skill={skill} color={c.onSkillBlock} opacity={0.14} />
        <CategoryGlyph skill={skill} size={compact ? 28 : 34} color={c.onSkillBlock} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" muted>
          {body}
        </Text>
      </View>
      {/* The unselected ring is a control boundary, so it uses trackStrong (3:1), not the hairline border. */}
      <View
        testID={`${testID}-radio`}
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          borderWidth: 2,
          borderColor: selected ? c.primary : c.trackStrong,
          backgroundColor: selected ? c.primary : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {selected ? <Icon name="check" size={16} color={c.onPrimary} strokeWidth={3} /> : null}
      </View>
    </PressableScale>
  );
}
