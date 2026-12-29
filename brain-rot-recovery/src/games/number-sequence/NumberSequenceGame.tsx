import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { fontFamily, useTheme } from '@/theme';
import { Text } from '@/ui';

import { ChoiceButton, Stage, useGameAccent } from '../kit';
import type { GameProps } from '../types';
import { makeItems, paramsFor } from './engine';
import { strings } from './strings';
import { useChoiceRounds } from '../kit/useChoiceRounds';

export function NumberSequenceGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, space, radius } = useTheme();
  const accent = useGameAccent();
  const { pick, rtl } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const items = useMemo(() => makeItems(params, seed), [params, seed]);
  const round = useChoiceRounds({ total: items.length, paused, onFinish, onProgress, timed: true });

  const item = items[round.index];
  const correctIndex = item.options.indexOf(item.answer);
  const n = item.terms.length;
  const gap = space.xs;
  const slotW = Math.floor((Math.min(area.width, 520) - gap * (n - 1)) / n);
  const digits = Math.max(...item.terms.map((v) => String(v).length));
  const fontSize = Math.max(16, Math.min(28, Math.floor(slotW / (digits * 0.62 + 0.6))));
  const spoken = item.terms.map((v, i) => (i === item.hidden ? s.blank : String(v))).join(', ');

  return (
    <Stage
      roundKey={round.index}
      prompt={s.prompt}
      answers={
        <View style={[styles.grid, { gap: space.sm }]}>
          {item.options.map((v, i) => (
            <ChoiceButton
              key={`${round.index}-${v}`}
              testID={`option-${i}`}
              onPress={() => round.choose(i, correctIndex)}
              state={round.stateOf(i, correctIndex)}
              accessibilityLabel={String(v)}
              style={styles.option}
            >
              <Text variant="number" style={styles.ltr}>
                {String(v)}
              </Text>
            </ChoiceButton>
          ))}
        </View>
      }
    >
      {/* Sequences always read left-to-right, also in Arabic. */}
      <View
        accessible
        accessibilityLabel={s.sequenceLabel.replace('{terms}', spoken)}
        style={{ flexDirection: rtl ? 'row-reverse' : 'row', gap }}
      >
        {item.terms.map((v, i) => {
          const isGap = i === item.hidden;
          const show = isGap ? (round.answered ? String(item.answer) : '?') : String(v);
          return (
            <View
              key={i}
              style={[
                styles.slot,
                {
                  width: slotW,
                  borderRadius: radius.sm,
                  backgroundColor: isGap ? accent.soft : c.surface,
                  borderColor: isGap ? accent.color : c.border,
                },
              ]}
            >
              <Text
                testID={isGap ? 'sequence-gap' : undefined}
                style={[styles.ltr, { fontSize, lineHeight: Math.round(fontSize * 1.3), fontFamily: fontFamily.bold, color: isGap ? accent.color : c.text }]}
              >
                {show}
              </Text>
            </View>
          );
        })}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  option: { width: '48%', flexGrow: 1 },
  slot: { height: 64, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  ltr: { writingDirection: 'ltr' },
});
