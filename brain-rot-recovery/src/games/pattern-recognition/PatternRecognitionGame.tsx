import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Text } from '@/ui';

import { ChoiceButton, Stage, useGameAccent } from '../kit';
import { useChoiceRounds } from '../kit/useChoiceRounds';
import type { GameProps } from '../types';
import { makeItems, paramsFor } from './engine';
import { FigurePanel } from './FigurePanel';
import { describeFigure, strings } from './strings';

export function PatternRecognitionGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, space, radius } = useTheme();
  const accent = useGameAccent();
  const { pick } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const items = useMemo(() => makeItems(params, seed), [params, seed]);
  const round = useChoiceRounds({ total: items.length, paused, onFinish, onProgress, timed: true });

  const item = items[round.index];
  const correctIndex = item.options.indexOf(item.answer);
  const width = Math.min(area.width, 520);
  const gap = space.xs;
  const cell = Math.floor((width - gap * 4) / 5);
  const panel = cell - 8;
  // Options: 2 × 2 grid under the sequence; keep them large but leave room for the row above.
  const optionPanel = Math.max(56, Math.min(Math.floor((width - space.sm) / 2) - 32, Math.floor((area.height - cell - 140) / 2) - 24));

  return (
    <Stage
      roundKey={round.index}
      prompt={s.prompt}
      answers={
        <View style={[styles.grid, { gap: space.sm }]}>
          {item.options.map((f, i) => (
            <ChoiceButton
              key={`${round.index}-${i}`}
              testID={`option-${i}`}
              onPress={() => round.choose(i, correctIndex)}
              state={round.stateOf(i, correctIndex)}
              accessibilityLabel={s.option.replace('{n}', String(i + 1)).replace('{figure}', describeFigure(s, f))}
              style={styles.option}
            >
              <FigurePanel figure={f} size={optionPanel} />
            </ChoiceButton>
          ))}
        </View>
      }
    >
      {/* The series follows reading order; the gap is always last. */}
      <View style={[styles.row, { gap }]}>
        {[...item.figures, null].map((f, i) => (
          <View
            key={i}
            accessible
            accessibilityLabel={
              f ? s.step.replace('{n}', String(i + 1)).replace('{figure}', describeFigure(s, f)) : s.missing
            }
            style={[
              styles.cell,
              {
                width: cell,
                height: cell,
                borderRadius: radius.sm,
                backgroundColor: f ? c.surface : accent.soft,
                borderColor: f ? c.border : accent.color,
                borderStyle: f || round.answered ? 'solid' : 'dashed',
              },
            ]}
          >
            {f ? (
              <FigurePanel figure={f} size={panel} />
            ) : round.answered ? (
              <FigurePanel figure={item.answer} size={panel} />
            ) : (
              <Text variant="title" color={accent.color} testID="pattern-gap">
                ?
              </Text>
            )}
          </View>
        ))}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  option: { width: '48%', flexGrow: 1 },
  row: { flexDirection: 'row' },
  cell: { borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
