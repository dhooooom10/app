import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { interpolate } from '@/i18n/core';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Button, Text } from '@/ui';

import { ChoiceButton, Hint, Shape, Stage, useGameClock, useOnce, type ChoiceState } from '../kit';
import type { GameProps } from '../types';
import { makeItems, paramsFor, type Group, type SymbolDef } from './engine';
import { Scale } from './Scale';
import { strings, type NoRushStrings } from './strings';

function describe(groups: Group[], symbols: SymbolDef[], s: NoRushStrings) {
  return groups.map((g) => `${g.n} × ${s.shapes[symbols[g.sym].kind]}`).join(' + ');
}

export function NoRushGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, space } = useTheme();
  const { pick, t } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const items = useMemo(() => makeItems(params, seed), [params, seed]);
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);

  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const correct = useRef(0);
  const item = items[index];

  useEffect(() => {
    onProgress?.(index, items.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const choose = (v: number) => {
    if (choice !== null) return; // only the first answer counts
    if (v === item.answer) correct.current++;
    setChoice(v);
  };

  const next = () => {
    if (index + 1 >= items.length) {
      onProgress?.(items.length, items.length);
      finish({ correct: correct.current, total: items.length, durationMs: clock.elapsed() });
      return;
    }
    setChoice(null);
    setIndex(index + 1);
  };

  const stateOf = (v: number): ChoiceState => {
    if (choice === null) return 'idle';
    if (v === item.answer) return 'correct';
    if (v === choice) return 'wrong';
    return 'dim';
  };

  const size = Math.round(Math.max(18, Math.min(28, area.width / 14)));
  const { target, qty, unit } = item.question;
  const unitSym = item.symbols[unit];
  const qGroups: Group[] = [{ sym: target, n: qty }];

  return (
    <Stage
      center={false}
      prompt={
        <View style={{ gap: space.xs }}>
          <Text variant="bodyStrong" center>
            {s.question}
          </Text>
          <Hint>{t('game.noTimer')}</Hint>
        </View>
      }
      answers={
        <View style={{ gap: space.sm }}>
          <View style={[styles.grid, { gap: space.sm }]}>
            {item.options.map((v) => (
              <ChoiceButton
                key={`${index}-${v}`}
                testID={`nr-opt-${v}`}
                onPress={() => choose(v)}
                state={stateOf(v)}
                accessibilityLabel={`${v} × ${s.shapes[unitSym.kind]}`}
                style={styles.option}
                minHeight={56}
              >
                <View style={styles.optionRow}>
                  <Text variant="title" style={{ writingDirection: 'ltr' }}>
                    {v}
                  </Text>
                  <Shape kind={unitSym.kind} color={c.game[unitSym.color]} size={20} />
                </View>
              </ChoiceButton>
            ))}
          </View>
          {choice !== null ? (
            <View style={{ gap: space.sm }}>
              <Hint tone={choice === item.answer ? 'success' : 'danger'}>{choice === item.answer ? t('game.correct') : t('game.wrong')}</Hint>
              <Button
                testID="nr-next"
                label={index + 1 >= items.length ? t('common.done') : t('common.next')}
                onPress={next}
                size="md"
              />
            </View>
          ) : null}
        </View>
      }
    >
      <ScrollView contentContainerStyle={{ gap: space.sm, paddingVertical: space.xs }}>
        {item.equations.map((eq, i) => (
          <Scale
            key={`${index}-${i}`}
            testID={`nr-scale-${i}`}
            left={eq.left}
            right={eq.right}
            symbols={item.symbols}
            size={size}
            accessibilityLabel={interpolate(s.balances, { left: describe(eq.left, item.symbols, s), right: describe(eq.right, item.symbols, s) })}
          />
        ))}
        <Scale
          testID="nr-question"
          left={qGroups}
          symbols={item.symbols}
          size={size}
          unknownUnit={unit}
          highlight
          accessibilityLabel={interpolate(s.balances, {
            left: describe(qGroups, item.symbols, s),
            right: `${s.unknown} × ${s.shapes[unitSym.kind]}`,
          })}
        />
      </ScrollView>
    </Stage>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  option: { width: '47%', flexGrow: 1 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
