import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import { useGameAccent } from '../kit/accent';

import type { GameModule } from '../types';
import { NumberSequenceGame } from './NumberSequenceGame';
import { strings, type NumberSequenceStrings } from './strings';

/** 2 4 6 8 ? → 10 */
function Example() {
  const { c, radius } = useTheme();
  const accent = useGameAccent();
  const { rtl } = useT();
  const cell = (v: string, gap = false) => (
    <View
      key={v}
      style={{
        minWidth: 36,
        paddingHorizontal: 6,
        paddingVertical: 4,
        borderRadius: radius.sm,
        borderWidth: 1.5,
        borderColor: gap ? accent.color : c.border,
        backgroundColor: gap ? accent.soft : c.surface,
        alignItems: 'center',
      }}
    >
      <Text variant="bodyStrong" color={gap ? accent.color : c.text} style={{ writingDirection: 'ltr' }}>
        {v}
      </Text>
    </View>
  );
  return (
    <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
      {['2', '4', '6', '8'].map((v) => cell(v))}
      {cell('?', true)}
      <Icon name="arrowRight" color={c.textMuted} physical />
      {cell('10')}
    </View>
  );
}

export const numberSequence: GameModule<NumberSequenceStrings> = {
  id: 'number-sequence',
  icon: 'sigma',
  strings,
  Component: NumberSequenceGame,
  Example,
};
