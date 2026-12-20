import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Button, Icon, Text } from '@/ui';
import { cue } from '@/ui/feedback';
import { haptic } from '@/ui/haptics';

import { Shape, Stage, useGameClock, useGameAccent } from '../kit';
import type { GameProps } from '../types';
import { accuracyOf, makeRounds, matches, paramsFor, type Rule } from './engine';
import { strings } from './strings';

type Mark = 'hit' | 'fa';
const RESERVED = 150; // rule header + done button + gaps

function RuleBadge({ rule }: { rule: Rule }) {
  const { c } = useTheme();
  if (rule.shape) return <Shape kind={rule.shape} color={rule.color ? c.game[rule.color] : c.text} outline={!rule.color} size={32} />;
  return <View style={[styles.swatch, { backgroundColor: c.game[rule.color!] }]} />;
}

export function SelectiveAttentionGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, radius, space } = useTheme();
  const accent = useGameAccent();
  const { pick } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const rounds = useMemo(() => makeRounds(params, seed), [params, seed]);
  const clock = useGameClock(paused);

  const [index, setIndex] = useState(0);
  const [marks, setMarks] = useState<Record<number, Mark>>({});
  const [reveal, setReveal] = useState(false);
  const roundStart = useRef(0);
  const roundHits = useRef(0);
  const stats = useRef({ hits: 0, falseAlarms: 0, targets: 0, rts: [] as number[] });
  const cancelLimit = useRef<(() => void) | null>(null);

  const round = rounds[index];
  const targetCount = useMemo(() => round.items.filter((it) => matches(round.rule, it)).length, [round]);

  const next = () => {
    const n = index + 1;
    if (n >= rounds.length) {
      const st = stats.current;
      onFinish({
        correct: st.hits,
        total: st.targets,
        accuracy: accuracyOf(st.hits, st.falseAlarms, st.targets),
        durationMs: clock.elapsed(),
        reactionTimesMs: st.rts,
        details: { falseAlarms: st.falseAlarms },
      });
      return;
    }
    setMarks({});
    setReveal(false);
    setIndex(n);
  };

  const endRound = (allFound: boolean) => {
    cancelLimit.current?.();
    stats.current.targets += targetCount;
    if (allFound) stats.current.rts.push(clock.elapsed() - roundStart.current);
    setReveal(true);
    clock.after(allFound ? 700 : 1400, next);
  };

  useEffect(() => {
    onProgress?.(index, rounds.length);
    roundStart.current = clock.elapsed();
    roundHits.current = 0;
    cancelLimit.current = clock.after(params.limitMs, () => endRound(false));
    return () => cancelLimit.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const tap = (i: number) => {
    if (reveal || marks[i]) return;
    if (matches(round.rule, round.items[i])) {
      haptic.tap();
      stats.current.hits++;
      roundHits.current++;
      setMarks((m) => ({ ...m, [i]: 'hit' }));
      if (roundHits.current >= targetCount) endRound(true);
    } else {
      cue.wrong();
      stats.current.falseAlarms++;
      setMarks((m) => ({ ...m, [i]: 'fa' }));
    }
  };

  const cell = Math.max(44, Math.floor(Math.min(area.width / round.cols, (area.height - RESERVED) / round.rows)));
  const found = Object.values(marks).filter((m) => m === 'hit').length;

  return (
    <Stage
      prompt={
        <View style={[styles.rule, { gap: space.sm, backgroundColor: c.surfaceAlt, borderRadius: radius.md, padding: space.sm }]}>
          <RuleBadge rule={round.rule} />
          <Text variant="bodyStrong" style={styles.flexText} testID="sa-rule">
            {s.ask(round.rule)}
          </Text>
          <Text variant="label" muted style={{ writingDirection: 'ltr' }} accessibilityLabel={`${s.found} ${found} / ${targetCount}`}>
            {`${found} / ${targetCount}`}
          </Text>
        </View>
      }
      answers={<Button label={s.done} variant="secondary" onPress={() => !reveal && endRound(false)} disabled={reveal} testID="sa-done" />}
    >
      <View style={{ width: cell * round.cols, flexDirection: 'row', flexWrap: 'wrap' }}>
        {round.items.map((it, i) => {
          const mark = marks[i];
          const missed = reveal && !mark && matches(round.rule, it);
          return (
            <Pressable
              key={i}
              testID={`sa-item-${i}`}
              accessibilityRole="button"
              accessibilityLabel={s.item(it.color, it.shape)}
              accessibilityState={{ selected: mark === 'hit' }}
              onPress={() => tap(i)}
              style={{ width: cell, height: cell, padding: 3 }}
            >
              <View
                style={[
                  styles.tile,
                  {
                    borderRadius: radius.sm,
                    borderColor: mark === 'hit' ? c.success : mark === 'fa' ? c.miss : missed ? accent.color : 'transparent',
                    backgroundColor: mark === 'hit' ? c.successSoft : mark === 'fa' ? c.missSoft : missed ? accent.soft : 'transparent',
                  },
                ]}
              >
                <Shape kind={it.shape} color={c.game[it.color]} size={cell - 14} scale={0.78} />
                {mark ? (
                  <View style={styles.badge}>
                    <Icon name={mark === 'hit' ? 'checkCircle' : 'xCircle'} size={14} color={mark === 'hit' ? c.success : c.miss} />
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  rule: { flexDirection: 'row', alignItems: 'center' },
  flexText: { flex: 1 },
  swatch: { width: 28, height: 28, borderRadius: 8 },
  tile: { flex: 1, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 1, end: 1 },
});
