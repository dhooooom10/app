import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Button, Text } from '@/ui';

import { ChoiceButton, Hint, Stage, useGameClock, useOnce, type ChoiceState } from '../kit';
import type { GameProps } from '../types';
import { makeStory, paramsFor } from './engine';
import { strings } from './strings';

export function ReadRememberGame({ level, seed, timeScale, short, paused, onFinish, onProgress }: GameProps) {
  const { c, radius, space, type } = useTheme();
  const { pick, t, lang } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const story = useMemo(() => makeStory(params, seed, lang), [params, seed, lang]);
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);

  const [phase, setPhase] = useState<'read' | 'quiz'>('read');
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const correct = useRef(0);
  const readingMs = useRef(0);
  const total = story.questions.length;
  const q = story.questions[index];

  useEffect(() => {
    onProgress?.(phase === 'read' ? 0 : index, total);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index]);

  const startQuiz = () => {
    readingMs.current = clock.elapsed();
    setPhase('quiz');
  };

  const choose = (i: number) => {
    if (choice !== null) return;
    if (i === q.answer) correct.current++;
    setChoice(i);
  };

  const next = () => {
    if (index + 1 >= total) {
      onProgress?.(total, total);
      finish({
        correct: correct.current,
        total,
        durationMs: clock.elapsed(),
        details: { readingMs: Math.round(readingMs.current), sentences: story.sentences.length },
      });
      return;
    }
    setChoice(null);
    setIndex(index + 1);
  };

  const stateOf = (i: number): ChoiceState => {
    if (choice === null) return 'idle';
    if (i === q.answer) return 'correct';
    if (i === choice) return 'wrong';
    return 'dim';
  };

  if (phase === 'read') {
    const body = type('body');
    return (
      <Stage
        center={false}
        prompt={<Hint>{s.readHint}</Hint>}
        answers={<Button testID="rr-ready" label={s.ready} icon="check" onPress={startQuiz} />}
      >
        <ScrollView
          style={[styles.card, { backgroundColor: c.surface, borderColor: c.border, borderRadius: radius.lg }]}
          contentContainerStyle={{ padding: space.lg }}
        >
          <Text
            testID="rr-story"
            accessibilityLabel={`${s.storyLabel}: ${story.sentences.join(' ')}`}
            style={{ fontSize: Math.round((body.fontSize ?? 16) * 1.1), lineHeight: Math.round((body.fontSize ?? 16) * 1.1 * 1.75) }}
          >
            {story.sentences.join(' ')}
          </Text>
        </ScrollView>
      </Stage>
    );
  }

  return (
    <Stage
      center={false}
      prompt={
        <Text variant="heading" center testID="rr-question" accessibilityRole="header">
          {q.prompt}
        </Text>
      }
      answers={
        choice !== null ? (
          <View style={{ gap: space.sm }}>
            <Hint tone={choice === q.answer ? 'success' : 'danger'}>{choice === q.answer ? t('game.correct') : t('game.wrong')}</Hint>
            <Button testID="rr-next" label={index + 1 >= total ? t('common.done') : t('common.next')} onPress={next} size="md" />
          </View>
        ) : undefined
      }
    >
      <ScrollView contentContainerStyle={{ gap: space.sm, paddingVertical: space.xs }}>
        {q.options.map((o, i) => (
          <ChoiceButton
            key={`${index}-${i}`}
            testID={`rr-opt-${i}`}
            onPress={() => choose(i)}
            state={stateOf(i)}
            accessibilityLabel={o}
            minHeight={56}
          >
            <Text variant="bodyStrong" center>
              {o}
            </Text>
          </ChoiceButton>
        ))}
      </ScrollView>
    </Stage>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderWidth: 1 },
});
