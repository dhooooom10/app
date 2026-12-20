import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useT, type TKey } from '@/i18n';
import { useTheme } from '@/theme';
import { SKILLS } from '@/core/types';
import { BreathOrb, Button, CategoryGlyph, CategoryPattern, Screen, Text, WellnessMark } from '@/ui';

const SLIDES: { art: 'skills' | 'deep' | 'calm'; title: TKey; body: TKey }[] = [
  { art: 'skills', title: 'onboarding.slide1Title', body: 'onboarding.slide1Body' },
  { art: 'deep', title: 'onboarding.slide2Title', body: 'onboarding.slide2Body' },
  { art: 'calm', title: 'onboarding.slide3Title', body: 'onboarding.slide3Body' },
];

/** Drawn art per slide: the five skill blocks, the deep-focus block, the calm breathing orb. */
function SlideArt({ art }: { art: 'skills' | 'deep' | 'calm' }) {
  const { c, radius } = useTheme();
  // One slow in-breath, then still: no idle loop.
  if (art === 'calm') {
    return (
      <BreathOrb size={150} phase="in">
        <WellnessMark kind="rest" size={44} color={c.wellness} />
      </BreathOrb>
    );
  }
  if (art === 'deep') {
    return (
      <View style={{ width: 150, height: 150, borderRadius: radius.xl, backgroundColor: c.skillBlock.deep, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <CategoryPattern skill="deep" color={c.onSkillBlock} opacity={0.14} />
        <CategoryGlyph skill="deep" size={64} color={c.onSkillBlock} />
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row', gap: 8, height: 150, alignItems: 'center', direction: 'ltr' }}>
      {SKILLS.map((s, i) => (
        <View
          key={s}
          style={{
            width: 52,
            height: 52 + (2 - Math.abs(i - 2)) * 22,
            borderRadius: radius.md,
            backgroundColor: c.skillBlock[s],
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <CategoryGlyph skill={s} size={24} color={c.onSkillBlock} />
        </View>
      ))}
    </View>
  );
}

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
        <SlideArt art={slide.art} />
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
        {/* Said once, on the first slide; the space stays reserved so the slides do not jump. */}
        <View style={{ opacity: i === 0 ? 1 : 0 }} accessibilityElementsHidden={i !== 0} importantForAccessibility={i === 0 ? 'auto' : 'no-hide-descendants'}>
          <Text variant="caption" muted center>
            {t('common.disclaimer')}
          </Text>
        </View>
      </View>
    </Screen>
  );
}
