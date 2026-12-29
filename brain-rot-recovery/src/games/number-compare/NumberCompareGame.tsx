import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { fontFamily, useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import { ChoiceButton, Hint, Stage, useGameAccent, useGameClock, type ChoiceState } from '../kit';
import type { GameProps } from '../types';
import { answerFor, makeTrials, paramsFor } from './engine';
import { strings } from './strings';

export function NumberCompareGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, space } = useTheme();
  const accent = useGameAccent();
  const { pick, t } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const trials = useMemo(() => makeTrials(params, seed), [params, seed]);
  const clock = useGameClock(paused);

  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<{ choice: 0 | 1 | null; ok: boolean } | null>(null);
  const shownAt = useRef(0);
  const stats = useRef({ correct: 0, misses: 0, rts: [] as number[] });
  const cancelLimit = useRef<(() => void) | null>(null);

  const trial = trials[index];
  const answer = answerFor(trial);

  const advance = () => {
    const n = index + 1;
    if (n >= trials.length) {
      onFinish({
        correct: stats.current.correct,
        total: trials.length,
        durationMs: clock.elapsed(),
        reactionTimesMs: stats.current.rts,
        details: { misses: stats.current.misses },
      });
      return;
    }
    setFeedback(null);
    setIndex(n);
  };

  useEffect(() => {
    onProgress?.(index, trials.length);
    shownAt.current = clock.elapsed();
    cancelLimit.current = clock.after(params.limitMs, () => {
      stats.current.misses++;
      setFeedback({ choice: null, ok: false });
      clock.after(600, advance);
    });
    return () => cancelLimit.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const choose = (i: 0 | 1) => {
    if (feedback) return;
    cancelLimit.current?.();
    const ok = i === answer;
    if (ok) {
      stats.current.correct++;
      stats.current.rts.push(clock.elapsed() - shownAt.current);
    }
    setFeedback({ choice: i, ok });
    clock.after(ok ? 250 : 600, advance);
  };

  const stateOf = (i: 0 | 1): ChoiceState => {
    if (!feedback) return 'idle';
    if (i === answer) return 'correct';
    if (i === feedback.choice) return 'wrong';
    return 'dim';
  };

  const larger = trial.ask === 'larger';
  const fontSize = Math.min(56, Math.floor(area.width / 6));

  return (
    <Stage
      prompt={
        <View
          // The rule is shown as text with an icon, not a filled pill, so it never reads as a button.
          style={[styles.cue, { padding: space.sm, gap: space.sm }]}
          testID={`cue-${trial.ask}`}
        >
          <Icon name={larger ? 'trendUp' : 'trendDown'} color={larger ? accent.color : c.text} />
          <Text variant="heading" color={larger ? accent.color : c.text}>
            {larger ? s.larger : s.smaller}
          </Text>
        </View>
      }
    >
      <View style={[styles.row, { gap: space.md }]}>
        {trial.pair.map((v, i) => (
          <ChoiceButton
            key={i}
            testID={`num-${i}`}
            onPress={() => choose(i as 0 | 1)}
            state={stateOf(i as 0 | 1)}
            accessibilityLabel={v.text}
            minHeight={140}
            style={styles.card}
          >
            <Text style={{ fontSize, lineHeight: Math.round(fontSize * 1.3), fontFamily: fontFamily.bold, color: c.text, writingDirection: 'ltr' }}>{v.text}</Text>
          </ChoiceButton>
        ))}
      </View>
      {feedback && feedback.choice === null ? <Hint tone="miss">{t('game.timeUp')}</Hint> : <View style={{ height: 22 }} />}
    </Stage>
  );
}

const styles = StyleSheet.create({
  cue: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignSelf: 'stretch', marginBottom: 12 },
  card: { flex: 1 },
});
