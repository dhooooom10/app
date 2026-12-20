import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';

import { ChoiceButton, Stage } from '../kit';
import { useChoiceRounds } from '../kit/useChoiceRounds';
import type { GameProps } from '../types';
import { makeItems, paramsFor, sameBlock } from './engine';
import { GridView } from './GridView';
import { describeBlock, strings } from './strings';

export function MissingPieceGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { space } = useTheme();
  const { pick, lang } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const items = useMemo(() => makeItems(params, seed), [params, seed]);
  const round = useChoiceRounds({ total: items.length, paused, onFinish, onProgress, timed: true });

  const item = items[round.index];
  const correctIndex = item.options.findIndex((o) => sameBlock(o, item.answer));
  const g = item.grid.length;
  const width = Math.min(area.width, 480);
  // Grid takes up to ~45% of the height; options share the rest in a 2 × 2 grid.
  const cell = Math.floor(Math.min(width * 0.86, area.height * 0.42) / g);
  const optionCell = Math.floor(Math.min((width - space.sm) / 2 - 28, area.height * 0.18) / item.block);
  const sep = lang === 'ar' ? '، ' : ', ';

  return (
    <Stage
      roundKey={round.index}
      prompt={s.prompt}
      answers={
        <View style={[styles.grid, { gap: space.sm }]}>
          {item.options.map((b, i) => (
            <ChoiceButton
              key={`${round.index}-${i}`}
              testID={`option-${i}`}
              onPress={() => round.choose(i, correctIndex)}
              state={round.stateOf(i, correctIndex)}
              accessibilityLabel={s.option.replace('{n}', String(i + 1)).replace('{cells}', describeBlock(s, b, sep))}
              style={styles.option}
            >
              <GridView grid={b} cell={optionCell} />
            </ChoiceButton>
          ))}
        </View>
      }
    >
      <View accessible accessibilityLabel={s.gridLabel.replace(/\{g\}/g, String(g))} testID={round.answered ? 'grid-revealed' : 'grid-open'}>
        <GridView grid={item.grid} cell={cell} hole={{ row: item.row, col: item.col, k: item.block }} reveal={round.answered} />
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  option: { width: '48%', flexGrow: 1, paddingVertical: 12 },
});
