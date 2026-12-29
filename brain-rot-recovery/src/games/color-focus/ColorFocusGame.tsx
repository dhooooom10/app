import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { fontFamily, useTheme } from '@/theme';
import { Text } from '@/ui';

import { ChoiceButton, Hint, Stage, useGameClock, type ChoiceState, useGameAccent } from '../kit';
import type { GameProps } from '../types';
import { answerFor, makeTrials, paramsFor, type ColorKey } from './engine';
import { strings } from './strings';

export function ColorFocusGame({ level, seed, timeScale, short, paused, onFinish, onProgress }: GameProps) {
  const { c, space } = useTheme();
  const accent = useGameAccent();
  const { pick, t } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const trials = useMemo(() => makeTrials(params, seed), [params, seed]);
  const clock = useGameClock(paused);

  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<{ choice: ColorKey | null; ok: boolean } | null>(null);
  const shownAt = useRef(0);
  const stats = useRef({ correct: 0, rts: [] as number[] });
  const cancelTimeout = useRef<(() => void) | null>(null);

  const trial = trials[index];

  const advance = () => {
    const next = index + 1;
    if (next >= trials.length) {
      onFinish({
        correct: stats.current.correct,
        total: trials.length,
        durationMs: clock.elapsed(),
        reactionTimesMs: stats.current.rts,
      });
      return;
    }
    setFeedback(null);
    setIndex(next);
  };

  // Show each trial, start its timer (if any).
  useEffect(() => {
    onProgress?.(index, trials.length);
    shownAt.current = clock.elapsed();
    if (params.limitMs) {
      cancelTimeout.current = clock.after(params.limitMs, () => {
        setFeedback({ choice: null, ok: false });
        clock.after(450, advance);
      });
    }
    return () => cancelTimeout.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const choose = (k: ColorKey) => {
    if (feedback) return;
    cancelTimeout.current?.();
    const ok = k === answerFor(trial);
    if (ok) {
      stats.current.correct++;
      stats.current.rts.push(clock.elapsed() - shownAt.current);
    }
    setFeedback({ choice: k, ok });
    clock.after(ok ? 250 : 500, advance);
  };

  const stateOf = (k: ColorKey): ChoiceState => {
    if (!feedback) return 'idle';
    if (k === answerFor(trial)) return 'correct'; // always reveal the right answer
    if (k === feedback.choice) return 'wrong';
    return 'dim';
  };

  const ink = c.game[trial.ink];
  return (
    <Stage
      prompt={
        <Text variant="bodyStrong" center color={trial.ask === 'word' ? accent.color : c.text}>
          {trial.ask === 'ink' ? s.askInk : s.askWord}
        </Text>
      }
      answers={
        <View style={[styles.grid, { gap: space.sm }]}>
          {trial.options.map((k) => (
            <ChoiceButton
              key={k}
              testID={`color-${k}`}
              onPress={() => choose(k)}
              state={stateOf(k)}
              accessibilityLabel={s.colors[k]}
              style={styles.option}
            >
              <View style={styles.optionRow}>
                <View style={[styles.swatch, { backgroundColor: c.game[k] }]} />
                <Text variant="bodyStrong">{s.colors[k]}</Text>
              </View>
            </ChoiceButton>
          ))}
        </View>
      }
    >
      <Text
        accessibilityLabel={`${s.colors[trial.word]}`}
        style={{ fontSize: 52, lineHeight: 72, fontFamily: fontFamily.bold, color: ink }}
        testID="stroop-word"
      >
        {s.colors[trial.word]}
      </Text>
      {feedback && !feedback.ok && feedback.choice === null ? <Hint tone="miss">{t('game.timeUp')}</Hint> : null}
    </Stage>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  option: { width: '48%', flexGrow: 1 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  swatch: { width: 22, height: 22, borderRadius: 11 },
});
