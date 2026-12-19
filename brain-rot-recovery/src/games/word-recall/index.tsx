import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import type { GameModule } from '../types';
import { strings, type WordRecallStrings } from './strings';
import { WordRecallGame } from './WordRecallGame';

/** "lion" was shown and is picked again; "tiger" was not shown. */
function Example() {
  const { c, radius } = useTheme();
  const { pick } = useT();
  const s = pick(strings);
  const chip = (label: string, ok: boolean) => (
    <View
      style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.sm, borderWidth: 2, borderColor: ok ? c.success : c.border, backgroundColor: ok ? c.successSoft : c.surface }}
    >
      <Text variant="label">{label}</Text>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text variant="bodyStrong">{s.words[0][4]}</Text>
      <Icon name="arrowRight" color={c.textMuted} />
      {chip(s.words[0][4], true)}
      {chip(s.words[0][10], false)}
    </View>
  );
}

export const wordRecall: GameModule<WordRecallStrings> = {
  id: 'word-recall',
  icon: 'book',
  strings,
  Component: WordRecallGame,
  Example,
};
