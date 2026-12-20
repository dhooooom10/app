import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useT, type TKey } from '@/i18n';
import { useTheme } from '@/theme';
import { Button, Icon, Screen, Text, type IconName } from '@/ui';

const SLIDES: { icon: IconName; title: TKey; body: TKey }[] = [
  { icon: 'sparkles', title: 'onboarding.slide1Title', body: 'onboarding.slide1Body' },
  { icon: 'mountain', title: 'onboarding.slide2Title', body: 'onboarding.slide2Body' },
  { icon: 'shield', title: 'onboarding.slide3Title', body: 'onboarding.slide3Body' },
];

/** First run, step 2: what the app is (and isn't). */
export default function IntroStep() {
  const { t } = useT();
  const { c, space, radius } = useTheme();
  const [i, setI] = useState(0);
  const slide = SLIDES[i];
  const last = i === SLIDES.length - 1;
  const next = () => (last ? router.push('/onboarding/goal') : setI(i + 1));

  return (
    <Screen
      scroll={false}
      footer={
        <View style={{ gap: space.sm }}>
          <Button label={t('common.next')} onPress={next} iconAfter="arrowRight" testID="onboarding-intro-next" />
          {!last ? <Button label={t('common.skip')} variant="ghost" onPress={() => router.push('/onboarding/goal')} /> : null}
        </View>
      }
    >
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.xl }}>
        <View style={{ width: 132, height: 132, borderRadius: 66, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={slide.icon} size={60} color={c.primary} />
        </View>
        <View style={{ gap: space.md }} accessibilityLiveRegion="polite">
          <Text variant="title" center accessibilityRole="header">
            {t(slide.title)}
          </Text>
          <Text muted center>
            {t(slide.body)}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {SLIDES.map((_, k) => (
            <View
              key={k}
              style={{ width: k === i ? 24 : 8, height: 8, borderRadius: radius.pill, backgroundColor: k === i ? c.primary : c.border }}
            />
          ))}
        </View>
        <Text variant="caption" muted center>
          {t('common.disclaimer')}
        </Text>
      </View>
    </Screen>
  );
}
