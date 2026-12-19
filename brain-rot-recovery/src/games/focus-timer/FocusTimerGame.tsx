import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { interpolate } from '@/i18n/core';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { ProgressRing, Text } from '@/ui';

import { Hint, Numpad, Shape, Stage, useGameClock, useOnce } from '../kit';
import { describeItem } from '../kit/items';
import type { GameProps } from '../types';
import { accuracyFor, makeStream, paramsFor } from './engine';
import { strings } from './strings';

type Phase = 'stream' | 'answer' | 'feedback';

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

export function FocusTimerGame({ level, seed, timeScale, short, paused, area, onFinish }: GameProps) {
  const { c, space } = useTheme();
  const { pick, lang } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const stream = useMemo(() => makeStream(params, seed), [params, seed]);
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);

  const [phase, setPhase] = useState<Phase>('stream');
  const [current, setCurrent] = useState(-1);
  const [left, setLeft] = useState(Math.ceil(params.durationMs / 1000));
  const [typed, setTyped] = useState('');
  const [answer, setAnswer] = useState<number | null>(null);

  useEffect(() => {
    const cancels: (() => void)[] = [];
    stream.items.forEach((it, i) => {
      cancels.push(clock.after(it.at, () => setCurrent(i)));
      cancels.push(clock.after(it.at + it.visibleMs, () => setCurrent(-1)));
    });
    const total = Math.ceil(params.durationMs / 1000);
    for (let sec = 1; sec <= total; sec++) cancels.push(clock.after(sec * 1000, () => setLeft(total - sec)));
    cancels.push(clock.after(params.durationMs, () => setPhase('answer')));
    return () => cancels.forEach((cancel) => cancel());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = () => {
    if (phase !== 'answer' || !typed) return;
    const count = Number(typed);
    setAnswer(count);
    setPhase('feedback');
    const durationMs = clock.elapsed();
    clock.after(2600, () =>
      finish({
        correct: count === stream.actual ? 1 : 0,
        total: 1,
        accuracy: accuracyFor(count, stream.actual),
        durationMs,
        details: { actual: stream.actual, answer: count },
      }),
    );
  };

  const targetName = describeItem(lang, stream.target);
  const totalSec = Math.ceil(params.durationMs / 1000);

  if (phase !== 'stream') {
    return (
      <Stage
        prompt={
          <View style={[styles.target, { gap: space.sm }]}>
            <Shape kind={stream.target.shape} color={c.game[stream.target.color]} size={36} />
            <Text variant="bodyStrong">{s.howMany}</Text>
          </View>
        }
        answers={<Numpad value={typed} onChange={setTyped} onSubmit={submit} maxLength={3} disabled={phase !== 'answer'} />}
      >
        {phase === 'feedback' && answer !== null ? (
          <Hint tone={answer === stream.actual ? 'success' : 'primary'}>{interpolate(s.result, { actual: stream.actual, answer })}</Hint>
        ) : null}
      </Stage>
    );
  }

  const shown = current >= 0 ? stream.items[current] : null;
  const size = Math.min(170, area.width * 0.45, area.height * 0.3);

  return (
    <Stage
      prompt={
        <View style={[styles.header, { gap: space.md }]}>
          <View style={[styles.target, { gap: space.sm }]} accessible accessibilityLabel={`${s.countThis}: ${targetName}`}>
            <Shape kind={stream.target.shape} color={c.game[stream.target.color]} size={32} />
            <Text variant="label">{s.countThis}</Text>
          </View>
          <ProgressRing value={left / totalSec} size={64} stroke={6} color={c.skill.deep}>
            <Text
              variant="caption"
              style={{ writingDirection: 'ltr' }}
              accessibilityLabel={interpolate(s.timeLeft, { s: left })}
              testID="ft-left"
            >
              {mmss(left)}
            </Text>
          </ProgressRing>
        </View>
      }
      answers={<Hint>{s.stay}</Hint>}
    >
      <View
        style={[styles.stage, { width: size + 40, height: size + 40, borderRadius: (size + 40) / 2, backgroundColor: c.surface, borderColor: c.border }]}
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={shown ? describeItem(lang, shown.item) : ' '}
        testID="ft-stage"
      >
        {shown ? <Shape kind={shown.item.shape} color={c.game[shown.item.color]} size={size} /> : null}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  target: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  stage: { borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
