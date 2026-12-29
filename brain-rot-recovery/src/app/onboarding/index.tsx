import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

import { changeLanguage } from '@/features/bootstrap';
import { makeTranslator, useT, type Lang } from '@/i18n';
import { useApp } from '@/state/store';
import { typeScale, useTheme } from '@/theme';
import { BrandMark, Button, OptionCard, Screen, Text, Wordmark } from '@/ui';

/** First run, step 1: language (shown in both languages so everyone can read it). */
export default function LanguageStep() {
  const current = useApp((s) => s.settings.language);
  const [lang, setLang] = useState<Lang>(current);
  const { space } = useTheme();
  const t = makeTranslator(lang).t;
  const { rtl: appRtl } = useT();
  // Preview the chosen language's direction before the app switches (the switch may reload).
  const rtl = lang === 'ar';
  const dir = { direction: rtl ? 'rtl' : 'ltr' } as const;
  // Icon mirrors arrows by the app's current direction; pick the name that points forward for the preview.
  const forward = rtl === appRtl ? 'arrowRight' : 'arrowLeft';
  // The page is now in the chosen language, so screen readers on web should read it as such.
  // (The app's own layout direction switches on Continue; this screen previews it below.)
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    }
  }, [lang, rtl]);

  const next = () => {
    if (lang !== current) changeLanguage(lang); // may reload the app to switch layout direction
    router.push('/onboarding/intro');
  };

  return (
    <Screen
      // On tall phones the brand and the choice sit in the middle instead of leaving a gap above the button.
      contentStyle={{ flexGrow: 1, justifyContent: 'center' }}
      footer={
        <View style={dir}>
          <Button label={t('common.continue')} onPress={next} testID="onboarding-language-next" iconAfter={forward} />
        </View>
      }
    >
      <View style={[dir, { gap: space.lg }]}>
        <View style={{ alignItems: 'center', gap: space.md, paddingTop: space.xxl }}>
          <BrandMark size={76} />
          <View accessible accessibilityRole="text" accessibilityLabel={t('common.appName')} style={{ height: typeScale.title.line, justifyContent: 'center' }}>
            <Wordmark capHeight={19} />
          </View>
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
          <OptionCard title="العربية" subtitle="Arabic" icon="globe" selected={lang === 'ar'} onPress={() => setLang('ar')} testID="lang-ar" dir={rtl ? 'rtl' : 'ltr'} />
          <OptionCard title="English" subtitle="الإنجليزية" icon="globe" selected={lang === 'en'} onPress={() => setLang('en')} testID="lang-en" dir={rtl ? 'rtl' : 'ltr'} />
        </View>
      </View>
    </Screen>
  );
}
