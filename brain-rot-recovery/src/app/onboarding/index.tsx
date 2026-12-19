import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { changeLanguage } from '@/features/bootstrap';
import { makeTranslator, type Lang } from '@/i18n';
import { useApp } from '@/state/store';
import { useTheme } from '@/theme';
import { Button, Icon, OptionCard, Screen, Text } from '@/ui';

/** First run, step 1: language (shown in both languages so everyone can read it). */
export default function LanguageStep() {
  const current = useApp((s) => s.settings.language);
  const [lang, setLang] = useState<Lang>(current);
  const { c, space } = useTheme();
  const t = makeTranslator(lang).t;

  const next = () => {
    if (lang !== current) changeLanguage(lang); // may reload the app to switch layout direction
    router.push('/onboarding/intro');
  };

  return (
    <Screen footer={<Button label={t('common.continue')} onPress={next} testID="onboarding-language-next" iconAfter="arrowRight" />}>
      <View style={{ alignItems: 'center', gap: space.md, paddingTop: space.xxl }}>
        <View style={{ backgroundColor: c.primarySoft, borderRadius: 40, padding: space.lg }}>
          <Icon name="brain" size={44} color={c.primary} />
        </View>
        <Text variant="title" center>
          {t('common.appName')}
        </Text>
        <Text muted center>
          {t('common.tagline')}
        </Text>
      </View>
      <View style={{ gap: space.sm, marginTop: space.xl }}>
        <Text variant="heading" accessibilityRole="header">
          {t('onboarding.languageTitle')}
        </Text>
        <Text variant="caption" muted>
          {t('onboarding.languageSubtitle')}
        </Text>
      </View>
      <View style={{ gap: space.md }} accessibilityRole="radiogroup">
        <OptionCard title="العربية" subtitle="Arabic" icon="globe" selected={lang === 'ar'} onPress={() => setLang('ar')} testID="lang-ar" />
        <OptionCard title="English" subtitle="الإنجليزية" icon="globe" selected={lang === 'en'} onPress={() => setLang('en')} testID="lang-en" />
      </View>
    </Screen>
  );
}
