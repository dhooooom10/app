import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Text } from '@/ui';

import type { GameModule } from '../types';
import { displayChar } from './engine';
import { SustainedAttentionGame } from './SustainedAttentionGame';
import { strings, type SustainedAttentionStrings } from './strings';

/** A short stream with the target highlighted: K · B · X · M (in Arabic: ق · ا · س · ل, read from the right). */
function Example() {
  const { c, radius } = useTheme();
  const { lang } = useT();
  const chars = ['K', 'B', 'X', 'M'];
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {chars.map((ch, i) => (
        <View
          key={i}
          style={{
            width: 44,
            height: 52,
            borderRadius: radius.sm,
            borderWidth: 2,
            borderColor: ch === 'X' ? c.primary : c.border,
            backgroundColor: ch === 'X' ? c.primarySoft : c.surface,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text variant="title" color={ch === 'X' ? c.primary : c.textMuted}>
            {displayChar(ch, lang)}
          </Text>
        </View>
      ))}
    </View>
  );
}

export const sustainedAttention: GameModule<SustainedAttentionStrings> = {
  id: 'sustained-attention',
  icon: 'scan',
  strings,
  Component: SustainedAttentionGame,
  Example,
};
