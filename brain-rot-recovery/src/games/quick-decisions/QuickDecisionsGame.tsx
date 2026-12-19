import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { interpolate } from '@/i18n/core';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import { ChoiceButton, Hint, Shape, Stage, useGameClock, useOnce, type ChoiceState } from '../kit';
import type { GameProps } from '../types';
import { makeTrials, paramsFor, type Statement } from './engine';
import { strings, type QuickDecisionsStrings } from './strings';

/** The sentence for a statement. Maths is kept left-to-right in both languages. */
export function statementText(st: Statement, s: QuickDecisionsStrings): { text: string; math: boolean } {
  switch (st.kind) {
    case 'arith':
      return { text: `${st.a} ${st.op} ${st.b} = ${st.shown}`, math: true };
    case 'compare':
      return { text: `${st.a} ${st.op} ${st.b}`, math: true };
    case 'parity':
      return { text: interpolate(st.claim === 'even' ? s.isEven : s.isOdd, { n: st.n }), math: false };
    case 'category':
      return { text: interpolate(s.categoryStatement, { item: s.items[st.cat][st.item], category: s.categories[st.claimed] }), math: false };
    case 'shape':
      return { text: interpolate(s.shapeSides, { n: st.sides }), math: false };
  }
}

export function QuickDecisionsGame({ level, seed, timeScale, short, paused, onFinish, onProgress }: GameProps) {
  const { c, space } = useTheme();
  const { pick, t } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const trials = useMemo(() => makeTrials(params, seed), [params, seed]);
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);

  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<{ choice: boolean | null; ok: boolean } | null>(null);
  const shownAt = useRef(0);
  const stats = useRef({ correct: 0, rts: [] as number[], timeouts: 0 });
  const cancelLimit = useRef<(() => void) | null>(null);

  const trial = trials[index];

  const advance = () => {
    const next = index + 1;
    if (next >= trials.length) {
      finish({
        correct: stats.current.correct,
        total: trials.length,
        durationMs: clock.elapsed(),
        reactionTimesMs: stats.current.rts,
        details: { timeouts: stats.current.timeouts },
      });
      return;
    }
    setFeedback(null);
    setIndex(next);
  };

  useEffect(() => {
    onProgress?.(index, trials.length);
    shownAt.current = clock.elapsed();
    cancelLimit.current = clock.after(params.limitMs, () => {
      stats.current.timeouts++;
      setFeedback({ choice: null, ok: false });
      clock.after(600, advance);
    });
    return () => cancelLimit.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const answer = (choice: boolean) => {
    if (feedback) return;
    cancelLimit.current?.();
    const ok = choice === trial.truth;
    if (ok) {
      stats.current.correct++;
      stats.current.rts.push(clock.elapsed() - shownAt.current);
    }
    setFeedback({ choice, ok });
    clock.after(ok ? 250 : 600, advance);
  };

  const stateOf = (v: boolean): ChoiceState => {
    if (!feedback) return 'idle';
    if (v === trial.truth) return 'correct';
    if (v === feedback.choice) return 'wrong';
    return 'dim';
  };

  const { text, math } = statementText(trial, s);

  return (
    <Stage
      prompt={
        <Text variant="bodyStrong" center muted>
          {s.question}
        </Text>
      }
      answers={
        <View style={[styles.row, { gap: space.md }]}>
          {[true, false].map((v) => (
            <ChoiceButton
              key={String(v)}
              testID={v ? 'qd-true' : 'qd-false'}
              onPress={() => answer(v)}
              state={stateOf(v)}
              accessibilityLabel={v ? t('game.true') : t('game.false')}
              minHeight={76}
              style={styles.flex}
            >
              <View style={styles.label}>
                <Icon name={v ? 'check' : 'close'} color={v ? c.success : c.danger} />
                <Text variant="heading">{v ? t('game.true') : t('game.false')}</Text>
              </View>
            </ChoiceButton>
          ))}
        </View>
      }
    >
      <View style={[styles.center, { gap: space.md }]}>
        {trial.kind === 'shape' ? <Shape kind={trial.shape} color={c.game.blue} size={110} /> : null}
        <Text
          testID="qd-statement"
          variant={math ? 'display' : 'title'}
          center
          style={math ? { writingDirection: 'ltr', fontSize: 40, lineHeight: 54 } : undefined}
        >
          {text}
        </Text>
        {feedback && feedback.choice === null ? <Hint tone="danger">{t('game.timeUp')}</Hint> : null}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  flex: { flex: 1 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  center: { alignItems: 'center' },
});
