import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import type { GameModule } from '../types';
import { QuickDecisionsGame } from './QuickDecisionsGame';
import { strings, type QuickDecisionsStrings } from './strings';

/** "7 + 5 = 13" → False. */
function Example() {
  const { c } = useTheme();
  const { t } = useT();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Text variant="heading" style={{ writingDirection: 'ltr' }}>
        7 + 5 = 13
      </Text>
      <Icon name="arrowRight" color={c.textMuted} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Icon name="close" color={c.danger} size={18} />
        <Text variant="bodyStrong" color={c.danger}>
          {t('game.false')}
        </Text>
      </View>
    </View>
  );
}

export const quickDecisions: GameModule<QuickDecisionsStrings> = {
  id: 'quick-decisions',
  icon: 'zap',
  strings,
  Component: QuickDecisionsGame,
  countdown: true,
  Example,
};
