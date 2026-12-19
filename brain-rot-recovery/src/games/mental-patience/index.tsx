import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from '@/ui';

import type { GameModule } from '../types';
import { MentalPatienceGame } from './MentalPatienceGame';
import { strings, type MentalPatienceStrings } from './strings';

/** A 4×4 grid with one missing number highlighted. */
function Example() {
  const { c } = useTheme();
  const grid = [
    [1, 2, 3, 4],
    [3, 4, 1, 2],
    [2, 1, 4, 0],
    [4, 3, 2, 1],
  ];
  return (
    <View style={{ backgroundColor: c.textMuted, padding: 2, gap: 2, direction: 'ltr' }}>
      {[0, 1].map((band) => (
        <View key={band} style={{ flexDirection: 'row', gap: 2 }}>
          {[0, 1].map((stack) => (
            <View key={stack} style={{ gap: 1, backgroundColor: c.border }}>
              {[0, 1].map((dr) => (
                <View key={dr} style={{ flexDirection: 'row', gap: 1 }}>
                  {[0, 1].map((dc) => {
                    const v = grid[band * 2 + dr][stack * 2 + dc];
                    return (
                      <View
                        key={dc}
                        style={{
                          width: 30,
                          height: 30,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: v ? c.surfaceAlt : c.primarySoft,
                        }}
                      >
                        <Text variant="bodyStrong" color={v ? c.text : c.primary}>
                          {v ? String(v) : '3'}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export const mentalPatience: GameModule<MentalPatienceStrings> = {
  id: 'mental-patience',
  icon: 'grid',
  strings,
  Component: MentalPatienceGame,
  Example,
};
