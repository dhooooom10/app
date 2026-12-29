import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { interpolate } from '@/i18n/core';
import { useT } from '@/i18n';
import { fontFamily, useTheme } from '@/theme';
import { Button, Text } from '@/ui';

import { ChoiceButton, Hint, Stage, useGameClock, useOnce, type ChoiceState } from '../kit';
import type { GameProps } from '../types';
import { makeRounds, paramsFor, scoreRound, studyDuration, type WordRef } from './engine';
import { strings } from './strings';

type Phase = 'study' | 'recall' | 'feedback';

export function WordRecallGame({ level, seed, timeScale, short, paused, onFinish, onProgress }: GameProps) {
  const { c, space } = useTheme();
  const { pick, t } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const rounds = useMemo(() => makeRounds(params, seed), [params, seed]);
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('study');
  const [showing, setShowing] = useState(-1);
  const [shown, setShown] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const stats = useRef({ hits: 0, falseAlarms: 0, credits: [] as number[] });

  const round = rounds[index];
  const word = (w: WordRef) => s.words[w.cat][w.idx];

  useEffect(() => {
    onProgress?.(index, rounds.length);
    const step = params.wordMs + params.gapMs;
    const cancels = round.studied.flatMap((_, k) => [
      clock.after(k * step, () => {
        setShowing(k);
        setShown(k + 1);
      }),
      clock.after(k * step + params.wordMs, () => setShowing(-1)),
    ]);
    cancels.push(clock.after(studyDuration(params), () => setPhase('recall')));
    return () => cancels.forEach((cancel) => cancel());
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
    clock.after(2000, () => {
      if (index + 1 >= rounds.length) {
        finish({
          correct: st.hits,
          total: params.words * rounds.length,
          accuracy: st.credits.reduce((a, b) => a + b, 0) / rounds.length,
          durationMs: clock.elapsed(),
          details: { falseAlarms: st.falseAlarms },
        });
      } else {
        setSelected(new Set());
        setShowing(-1);
        setShown(0);
        setPhase('study');
        setIndex(index + 1);
      }
    });
  };

  if (phase === 'study') {
    return (
      <Stage prompt={s.study}>
        <Text
          testID="wr-study"
          accessibilityLiveRegion="assertive"
          style={{ fontSize: 40, lineHeight: 60, fontFamily: fontFamily.bold, color: c.text, textAlign: 'center' }}
        >
          {showing >= 0 ? word(round.studied[showing]) : ' '}
        </Text>
        <Hint>{t('game.progress', { n: Math.max(1, shown), total: params.words })}</Hint>
      </Stage>
    );
  }

  const stateOf = (i: number): ChoiceState => {
    const on = selected.has(i);
    if (phase === 'recall') return on ? 'selected' : 'idle';
    const seen = round.grid[i].seen;
    if (on) return seen ? 'correct' : 'wrong';
    return seen ? 'selected' : 'dim'; // reveal the words that were missed
  };

  const cols = round.grid.length <= 12 ? 2 : 3;
  const result = phase === 'feedback' ? scoreRound(round, selected) : null;

  return (
    <Stage
      center={false}
      prompt={
        result ? (
          <View>
            <Hint tone={result.credit === 1 ? 'success' : 'primary'}>{interpolate(s.found, { n: result.hits, total: params.words })}</Hint>
            {result.falseAlarms ? <Hint tone="miss">{interpolate(s.wrongPicks, { n: result.falseAlarms })}</Hint> : null}
          </View>
        ) : (
          <Text variant="bodyStrong" center>
            {s.pickSeen}
          </Text>
        )
      }
      answers={<Button label={s.done} onPress={done} disabled={phase !== 'recall' || selected.size === 0} full testID="wr-done" />}
    >
      <ScrollView contentContainerStyle={[styles.grid, { gap: space.sm }]}>
        {round.grid.map((cell, i) => (
          <ChoiceButton
            key={i}
            testID={`wr-word-${i}`}
            onPress={() => toggle(i)}
            state={stateOf(i)}
            accessibilityLabel={word(cell.word) + (selected.has(i) ? `, ${s.selected}` : '')}
            minHeight={52}
            style={{ width: cols === 2 ? '47%' : '30%', flexGrow: 1 }}
          >
            <Text variant="label" center numberOfLines={1} adjustsFontSizeToFit>
              {word(cell.word)}
            </Text>
          </ChoiceButton>
        ))}
      </ScrollView>
    </Stage>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', paddingBottom: 4 },
});
