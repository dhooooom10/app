import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';

import { Shape } from '../kit';
import type { GameModule } from '../types';
import { DistractionGame } from './DistractionGame';
import { strings, type DistractionStrings } from './strings';

/** ← ← → ← ← : the middle arrow points right. */
function Example() {
  const { c } = useTheme();
  const { rtl } = useT();
  const dirs = [270, 270, 90, 270, 270];
  return (
    <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', gap: 4 }}>
      {dirs.map((r, i) => (
        <Shape key={i} kind="arrow" color={i === 2 ? c.primary : c.textMuted} size={34} rotation={r} />
      ))}
    </View>
  );
}

export const distraction: GameModule<DistractionStrings> = {
  id: 'distraction',
  icon: 'bellOff',
  strings,
  Component: DistractionGame,
  countdown: true,
  Example,
};
