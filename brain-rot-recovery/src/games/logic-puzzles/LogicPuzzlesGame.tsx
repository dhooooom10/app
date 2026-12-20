import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { duration, useTheme } from '@/theme';
import { Reveal, Text } from '@/ui';

import { ChoiceButton } from '../kit';
import { useChoiceRounds } from '../kit/useChoiceRounds';
import type { GameProps } from '../types';
import { makeItems, paramsFor, type Answer, type Puzzle } from './engine';
import { fill, strings, type LogicPuzzleStrings } from './strings';

export function clueText(s: LogicPuzzleStrings, p: Puzzle, i: number) {
  const c = p.clues[i];
  const a = s.attrs[p.attr];
  return c.inverse ? fill(a.less, { a: s.names[c.less], b: s.names[c.more] }) : fill(a.more, { a: s.names[c.more], b: s.names[c.less] });
}

export function questionText(s: LogicPuzzleStrings, p: Puzzle) {
  const a = s.attrs[p.attr];
  const q = p.question;
  return q.kind === 'compare' ? fill(a.compare, { a: s.names[q.a], b: s.names[q.b] }) : a[q.kind];
}

export function LogicPuzzlesGame({ level, seed, timeScale, short, paused, onFinish, onProgress }: GameProps) {
  const { c, space, radius } = useTheme();
  const { pick, t } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const items = useMemo(() => makeItems(params, seed), [params, seed]);
  const round = useChoiceRounds({ total: items.length, paused, onFinish, onProgress, timed: false });

  const puzzle = items[round.index];
  const correctIndex = puzzle.options.indexOf(puzzle.answer);
  const label = (o: Answer) => (o === 'yes' ? t('game.yes') : o === 'no' ? t('game.no') : o === 'cant' ? s.cantTell : s.names[o]);
  const isCompare = puzzle.question.kind === 'compare';

  return (
    <View style={[styles.flex, { gap: space.md }]}>
      <ScrollView style={styles.flex} contentContainerStyle={[styles.content, { gap: space.md }]}>
        <Reveal trigger={round.index} rise={6} duration={duration.normal} style={{ gap: space.md }}>
          <View style={{ backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: radius.md, padding: space.lg, gap: space.sm }}>
            <Text variant="label" muted>
              {s.clues}
            </Text>
            {puzzle.clues.map((_, i) => (
              <View key={`${round.index}-${i}`} style={styles.clueRow}>
                <View style={[styles.dot, { backgroundColor: c.skill.logic }]} />
                <Text variant="bodyStrong" style={styles.flex}>
                  {clueText(s, puzzle, i)}
                </Text>
              </View>
            ))}
          </View>
          <Text variant="heading" center testID="logic-question" accessibilityRole="header">
            {questionText(s, puzzle)}
          </Text>
        </Reveal>
      </ScrollView>
      <View style={[isCompare ? styles.column : styles.grid, { gap: space.sm }]}>
        {puzzle.options.map((o, i) => (
          <ChoiceButton
            key={`${round.index}-${String(o)}`}
            testID={`option-${i}`}
            label={label(o)}
            onPress={() => round.choose(i, correctIndex)}
            state={round.stateOf(i, correctIndex)}
            minHeight={isCompare ? 56 : 64}
            style={isCompare ? undefined : styles.option}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center' },
  clueRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  column: { flexDirection: 'column' },
  option: { width: '48%', flexGrow: 1 },
});
