import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { duration, useTheme } from '@/theme';
import { Reveal, Text } from '@/ui';

import { ChoiceButton } from '../kit';
import { useChoiceRounds } from '../kit/useChoiceRounds';
import type { GameProps } from '../types';
import { DataTable } from './DataTable';
import { makeItems, paramsFor } from './engine';
import { strings } from './strings';
import { itemText, optionText } from './text';

export function CriticalThinkingGame({ level, seed, timeScale, short, paused, onFinish, onProgress }: GameProps) {
  const { c, space, radius } = useTheme();
  const { pick, t } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const items = useMemo(() => makeItems(params, seed), [params, seed]);
  const round = useChoiceRounds({ total: items.length, paused, onFinish, onProgress, timed: false });

  const item = items[round.index];
  const cx = s.contexts[item.context];
  const cols = item.table[0].length;
  const isStatement = item.question.kind === 'statement';
  const verdicts = { true: t('game.true'), false: t('game.false') };
  const wide = item.options.length === 4 && item.options[0].t !== 'verdict';

  return (
    <View style={[styles.flex, { gap: space.md }]}>
      <ScrollView style={styles.flex} contentContainerStyle={[styles.content, { gap: space.md }]}>
        <Reveal trigger={round.index} rise={6} duration={duration.normal} style={{ gap: space.md }}>
          <DataTable title={cx.title} rowNames={cx.names} colNames={cx.cols.slice(0, cols)} table={item.table} />
          {isStatement ? (
            <View style={{ gap: space.xs }}>
              <Text variant="label" muted center>
                {s.statementPrompt}
              </Text>
              <View style={{ backgroundColor: c.skillSoft.logic, borderRadius: radius.md, padding: space.md }}>
                <Text variant="bodyStrong" center testID="ct-question">
                  {itemText(s, item)}
                </Text>
              </View>
            </View>
          ) : (
            <Text variant="heading" center testID="ct-question" accessibilityRole="header">
              {itemText(s, item)}
            </Text>
          )}
        </Reveal>
      </ScrollView>
      <View style={[wide ? styles.grid : styles.row, { gap: space.sm }]}>
        {item.options.map((o, i) => {
          const text = optionText(s, item, o, verdicts);
          return (
            <ChoiceButton
              key={`${round.index}-${i}`}
              testID={`option-${i}`}
              onPress={() => round.choose(i, item.answer)}
              state={round.stateOf(i, item.answer)}
              accessibilityLabel={text}
              minHeight={56}
              style={wide ? styles.half : styles.third}
            >
              <Text variant="bodyStrong" center numberOfLines={2} style={o.t === 'num' ? styles.ltr : undefined}>
                {text}
              </Text>
            </ChoiceButton>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  row: { flexDirection: 'row' },
  half: { width: '48%', flexGrow: 1 },
  third: { flex: 1 },
  ltr: { writingDirection: 'ltr' },
});
