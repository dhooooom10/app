import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AGE_GROUPS, type AgeGroup } from '@/core/types';
import { useT } from '@/i18n';
import { updateProfile, updateSettings, useApp } from '@/state/store';
import { useTheme } from '@/theme';
import { Button, Header, OptionCard, Screen, Text, type IconName } from '@/ui';

const ICON: Record<AgeGroup, IconName> = { child: 'star', teen: 'zap', adult: 'user', senior: 'sun' };

/** First run, step 3: age group (sets time limits, starting difficulty and account rules). */
export default function AgeStep() {
  const { t } = useT();
  const { space } = useTheme();
  const saved = useApp((s) => s.profile.ageGroup);
  const textScale = useApp((s) => s.settings.textScale);
  const [age, setAge] = useState<AgeGroup | null>(saved);

  const next = () => {
    if (!age) return;
    updateProfile({ ageGroup: age });
    // Larger text by default for seniors (can be changed in Settings).
    if (age === 'senior' && textScale === 1) updateSettings({ textScale: 1.15 });
    router.push('/onboarding/start');
  };

  return (
    <Screen
      header={<Header />}
      footer={<Button label={t('common.continue')} onPress={next} disabled={!age} iconAfter="arrowRight" testID="onboarding-age-next" />}
    >
      <View style={{ gap: space.sm }}>
        <Text variant="title" accessibilityRole="header">
          {t('onboarding.ageTitle')}
        </Text>
        <Text muted>{t('onboarding.ageSubtitle')}</Text>
      </View>
      <View style={{ gap: space.md }} accessibilityRole="radiogroup">
        {AGE_GROUPS.map((g) => (
          <OptionCard
            key={g}
            icon={ICON[g]}
            title={t(`ageGroups.${g}`)}
            subtitle={t(`ageGroups.${g}Range`)}
            note={t(`ageGroups.${g}Note`)}
            selected={age === g}
            onPress={() => setAge(g)}
            testID={`age-${g}`}
          />
        ))}
      </View>
    </Screen>
  );
}
