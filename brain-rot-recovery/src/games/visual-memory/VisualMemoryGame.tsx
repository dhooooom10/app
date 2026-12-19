import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { interpolate } from '@/i18n/core';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Button, Text } from '@/ui';

import { ChoiceButton, Hint, Shape, Stage, useGameClock, useOnce, type ChoiceState } from '../kit';
import { describeItem } from '../kit/items';
import type { GameProps } from '../types';
import { makeRounds, paramsFor, scoreRound } from './engine';
import { strings } from './strings';

type Phase = 'study' | 'recall' | 'feedback';

export function VisualMemoryGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, space } = useTheme();
  const { pick, lang } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const rounds = useMemo(() => makeRounds(params, seed), [params, seed]);
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('study');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const stats = useRef({ hits: 0, falseAlarms: 0, credits: [] as number[] });

  const round = rounds[index];

  useEffect(() => {
    onProgress?.(index, rounds.length);
    const cancel = clock.after(params.studyMs, () => setPhase('recall'));
    return cancel;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const toggle = (i: number) => {
    if (phase !== 'recall') return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  const done = () => {
    if (phase !== 'recall' || selected.size === 0) return;
    const { hits, falseAlarms, credit } = scoreRound(round, selected);
    const st = stats.current;
    st.hits += hits;
    st.falseAlarms += falseAlarms;
    st.credits.push(credit);
    setPhase('feedback');
    onProgress?.(index + 1, rounds.length);
    clock.after(1600, () => {
      if (index + 1 >= rounds.length) {
        finish({
          correct: st.hits,
          total: params.items * rounds.length,
          accuracy: st.credits.reduce((a, b) => a + b, 0) / rounds.length,
          durationMs: clock.elapsed(),
          details: { falseAlarms: st.falseAlarms },
        });
      } else {
        setSelected(new Set());
        setPhase('study');
        setIndex(index + 1);
      }
    });
  };

  const stateOf = (i: number): ChoiceState => {
    const on = selected.has(i);
    if (phase === 'recall') return on ? 'selected' : 'idle';
    const seen = round.grid[i].seen;
    if (on) return seen ? 'correct' : 'wrong';
    return seen ? 'selected' : 'dim'; // reveal the ones that were missed
  };

  const gap = space.sm;
  if (phase === 'study') {
    const n = round.studied.length;
    const cols = Math.min(4, n);
    const rows = Math.ceil(n / cols);
    const size = Math.floor(Math.min(96, (area.width - gap * (cols - 1)) / cols, (area.height - 80 - gap * (rows - 1)) / rows));
    return (
      <Stage prompt={s.study}>
        <View style={[styles.grid, { gap, width: cols * size + (cols - 1) * gap }]} testID="vm-study">
          {round.studied.map((item, i) => (
            <View
              key={i}
              accessible
              accessibilityLabel={describeItem(lang, item)}
              style={[styles.tile, { width: size, height: size, backgroundColor: c.surface, borderColor: c.border }]}
            >
              <Shape kind={item.shape} color={c.game[item.color]} size={size * 0.7} />
            </View>
          ))}
        </View>
      </Stage>
    );
  }

  const n = round.grid.length;
  const cols = n <= 6 ? 3 : 4;
  const rows = Math.ceil(n / cols);
  const size = Math.floor(Math.max(56, Math.min(92, (area.width - gap * (cols - 1)) / cols, (area.height - 150 - gap * (rows - 1)) / rows)));
  const result = phase === 'feedback' ? scoreRound(round, selected) : null;

  return (
    <Stage
      prompt={
        result ? (
          <View>
            <Hint tone={result.credit === 1 ? 'success' : 'primary'}>{interpolate(s.found, { n: result.hits, total: params.items })}</Hint>
            {result.falseAlarms ? <Hint tone="danger">{interpolate(s.wrongPicks, { n: result.falseAlarms })}</Hint> : null}
          </View>
        ) : (
          <Text variant="bodyStrong" center>
            {s.pickSeen}
          </Text>
        )
      }
      answers={<Button label={s.done} onPress={done} disabled={phase !== 'recall' || selected.size === 0} full testID="vm-done" />}
    >
      <View style={[styles.grid, { gap, width: cols * size + (cols - 1) * gap }]}>
        {round.grid.map((cell, i) => (
          <ChoiceButton
            key={i}
            testID={`vm-item-${i}`}
            onPress={() => toggle(i)}
            state={stateOf(i)}
            accessibilityLabel={describeItem(lang, cell.item) + (selected.has(i) ? `, ${s.selected}` : '')}
            minHeight={size}
            style={{ width: size, height: size, padding: 4 }}
          >
            <Shape kind={cell.item.shape} color={c.game[cell.item.color]} size={size * 0.62} />
          </ChoiceButton>
        ))}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  tile: { borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
