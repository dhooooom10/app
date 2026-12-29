import { View } from 'react-native';

import { aboutPage } from '@/content/about';
import { policyParagraphs } from '@/content/privacy';
import { PREMIUM_ENABLED } from '@/core/entitlements';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Header, Screen, Text } from '@/ui';

export default function AboutScreen() {
  const { t, pick } = useT();
  const { space } = useTheme();
  return (
    <Screen header={<Header title={t('about.title')} />} testID="screen-about">
      {policyParagraphs(pick(aboutPage), { cloud: false, monetized: PREMIUM_ENABLED }).map((s) => (
        <View key={s.heading} style={{ gap: space.sm }}>
          <Text variant="heading" accessibilityRole="header">
            {s.heading}
          </Text>
          {s.paragraphs.map((p, i) => (
            <Text key={i}>{p}</Text>
          ))}
        </View>
      ))}
    </Screen>
  );
}
