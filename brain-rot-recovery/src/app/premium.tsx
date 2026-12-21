import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { PREMIUM_ENABLED } from '@/core/entitlements';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Card, Header, Icon, Screen, Text } from '@/ui';

/**
 * Premium overview. Purchases are deliberately not implemented in this release:
 * subscriptions come only after the core experience is complete and tested.
 * This screen is reachable only when EXPO_PUBLIC_PREMIUM_ENABLED=true; otherwise, even from a
 * direct link, it redirects home (version 1.0 is free, with no purchases).
 */
export default function PremiumScreen() {
  if (!PREMIUM_ENABLED) return <Redirect href="/" />;
  return <PremiumBody />;
}

function PremiumBody() {
  const { t } = useT();
  const { c, space } = useTheme();
  return (
    <Screen header={<Header title={t('premium.title')} />} testID="screen-premium">
      <View style={{ alignItems: 'center', gap: space.md }}>
        <Icon name="crown" size={48} color={c.accent} />
        <Text muted center>
          {t('premium.subtitle')}
        </Text>
      </View>
      <Card style={{ gap: space.xs }}>
        <Text variant="heading">{t('premium.freeTitle')}</Text>
        <Text muted>{t('premium.freeItems')}</Text>
      </Card>
      <Card tone="accent" style={{ gap: space.xs }}>
        <Text variant="heading">{t('premium.premiumTitle')}</Text>
        <Text>{t('premium.premiumItems')}</Text>
      </Card>
      <Card tone="alt">
        <Text variant="caption" muted center>
          {t('premium.unavailable')}
        </Text>
      </Card>
    </Screen>
  );
}
