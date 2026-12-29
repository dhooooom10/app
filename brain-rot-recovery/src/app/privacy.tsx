import { View } from 'react-native';

import { policyParagraphs, privacyPolicy, PRIVACY_UPDATED } from '@/content/privacy';
import { PREMIUM_ENABLED } from '@/core/entitlements';
import { cloudConfig } from '@/features/cloud/supabase';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Header, Screen, Text } from '@/ui';

export default function PrivacyScreen() {
  const { t, pick } = useT();
  const { space } = useTheme();
  const cloud = !!cloudConfig();
  return (
    <Screen header={<Header title={t('privacy.title')} />} testID="screen-privacy">
      {policyParagraphs(pick(privacyPolicy), { cloud, monetized: PREMIUM_ENABLED }).map((s) => (
        <View key={s.heading} style={{ gap: space.sm }}>
          <Text variant="heading" accessibilityRole="header">
            {s.heading}
          </Text>
          {s.paragraphs.map((p, i) => (
            <Text key={i}>{p}</Text>
          ))}
        </View>
      ))}
      <Text variant="caption" muted style={{ writingDirection: 'ltr' }}>
        {PRIVACY_UPDATED}
      </Text>
    </Screen>
  );
}
