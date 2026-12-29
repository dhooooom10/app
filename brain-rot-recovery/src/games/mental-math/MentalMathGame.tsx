import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { interpolate } from '@/i18n/core';
import { useT } from '@/i18n';
import { fontFamily, useTheme } from '@/theme';
import { cue, Text } from '@/ui';

import { Hint, Numpad, Stage, useGameClock, useOnce } from '../kit';
import type { GameProps } from '../types';
import { makeProblems, paramsFor, type Problem } from './engine';
import { strings, type MentalMathStrings } from './strings';

export const problemText = (p: Problem, s: MentalMathStrings) =>
  p.kind === 'expr' ? p.text : interpolate(s.percentOf, { pct: p.pct, of: p.of });

export function MentalMathGame({ level, seed, timeScale, short, paused, onFinish, onProgress }: GameProps) {
  const { c, space } = useTheme();
  const { pick, t } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const problems = useMemo(() => makeProblems(params, seed), [params, seed]);
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);

  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const shownAt = useRef(0);
  const stats = useRef({ correct: 0, rts: [] as number[] });

  const problem = problems[index];

  useEffect(() => {
    onProgress?.(index, problems.length);
    shownAt.current = clock.elapsed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const submit = () => {
    if (feedback !== null || !typed) return;
    const ok = Number(typed) === problem.answer;
    if (ok) {
      stats.current.correct++;
      stats.current.rts.push(clock.elapsed() - shownAt.current);
      cue.correct();
    } else {
      cue.wrong();
    }
    setFeedback(ok);
    clock.after(ok ? 450 : params.revealMs, () => {
      const next = index + 1;
      if (next >= problems.length) {
        finish({ correct: stats.current.correct, total: problems.length, durationMs: clock.elapsed(), reactionTimesMs: stats.current.rts });
        return;
      }
      setTyped('');
      setFeedback(null);
      setIndex(next);
    });
  };

  return (
    <Stage
      roundKey={index}
      prompt={
        <Text variant="bodyStrong" center muted>
          {s.solve}
        </Text>
      }
      answers={
        <Numpad
          value={typed}
          onChange={setTyped}
          onSubmit={submit}
          maxLength={String(problem.answer).length + 2}
          disabled={feedback !== null}
        />
      }
    >
      <View style={[styles.center, { gap: space.sm }]}>
        <Text
          testID="mm-problem"
          center
          style={{
            fontSize: 44,
            lineHeight: 60,
            fontFamily: fontFamily.bold,
            color: c.text,
            writingDirection: problem.kind === 'expr' ? 'ltr' : undefined,
          }}
        >
          {problemText(problem, s)}
        </Text>
        {feedback === true ? <Hint tone="success">{t('game.correct')}</Hint> : null}
        {feedback === false ? <Hint tone="miss">{interpolate(s.answerWas, { x: problem.answer })}</Hint> : null}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
});
