import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Text } from '@/ui';

import type { GameModule } from '../types';
import { ReadRememberGame } from './ReadRememberGame';
import { strings, type ReadRememberStrings } from './strings';

const SAMPLE = {
  en: { story: 'Sara bought 6 apples…', q: 'How many apples?', a: '6' },
  ar: { story: 'اشترت سارة 6 حبات تفاح…', q: 'كم حبة تفاح؟', a: '6' },
};

/** Read a line, then answer about it from memory. */
function Example() {
  const { c, radius, space } = useTheme();
  const { pick } = useT();
  const ex = pick(SAMPLE);
  return (
    <View style={{ gap: space.sm, alignItems: 'center' }}>
      <View style={{ borderWidth: 1, borderColor: c.border, borderRadius: radius.md, padding: space.sm, backgroundColor: c.surface }}>
        <Text>{ex.story}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Text variant="bodyStrong">{ex.q}</Text>
        <View style={{ backgroundColor: c.successSoft, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 2 }}>
          <Text variant="bodyStrong" color={c.success}>
            {ex.a}
          </Text>
        </View>
      </View>
    </View>
  );
}

export const readRemember: GameModule<ReadRememberStrings> = {
  id: 'read-remember',
  icon: 'book',
  strings,
  Component: ReadRememberGame,
  Example,
};
