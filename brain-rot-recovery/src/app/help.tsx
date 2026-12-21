import { View } from 'react-native';

import { helpPage } from '@/content/help';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Card, Header, Icon, Screen, Text } from '@/ui';

/**
 * "Need help?" (Settings → About). Calm, plain guidance towards emergency services and people
 * who can help. The first section, for immediate danger, sits in a soft card so it is found first;
 * no red, no alarm, no sound.
 */
export default function HelpScreen() {
  const { t, pick } = useT();
  const { c, space } = useTheme();
  const [urgent, ...rest] = pick(helpPage);
  return (
    <Screen header={<Header title={t('help.title')} />} testID="screen-help">
      <Card tone="wellness" style={{ gap: space.sm }} testID="help-urgent">
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
          <View style={{ paddingTop: 4 }}>
            <Icon name="heart" size={20} color={c.text} />
          </View>
          <Text variant="heading" accessibilityRole="header" style={{ flex: 1 }}>
            {urgent.heading}
          </Text>
        </View>
        {urgent.body.map((p, i) => (
          <Text key={i}>{p}</Text>
        ))}
      </Card>
      {rest.map((s) => (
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
