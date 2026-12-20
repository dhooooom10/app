import { View } from 'react-native';

import { aboutPage } from '@/content/about';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Header, Screen, Text } from '@/ui';

export default function AboutScreen() {
  const { t, pick } = useT();
  const { space } = useTheme();
  return (
    <Screen header={<Header title={t('about.title')} />} testID="screen-about">
      {pick(aboutPage).map((s) => (
        <View key={s.heading} style={{ gap: space.sm }}>
          <Text variant="heading" accessibilityRole="header">
            {s.heading}
          </Text>
          {s.body.map((p, i) => (
            <Text key={i}>{p}</Text>
          ))}
        </View>
      ))}
    </Screen>
  );
}
