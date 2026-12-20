import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Button, Icon } from '@/ui';
import { cue } from '@/ui/feedback';

import { Hint, Shape, useGameClock, useGameAccent } from '../kit';
import type { GameProps } from '../types';
import { accuracyOf, makeRounds, paramsFor, type Cell } from './engine';
import { strings } from './strings';

const RESERVED = 110; // status line + button + gaps

export function SpotDifferenceGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, radius, space } = useTheme();
  const accent = useGameAccent();
  const { pick, t } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const rounds = useMemo(() => makeRounds(params, seed), [params, seed]);
  const clock = useGameClock(paused);

  const [index, setIndex] = useState(0);
  const [found, setFound] = useState<number[]>([]);
  const [flash, setFlash] = useState<number | null>(null);
  const [reveal, setReveal] = useState(false);
  const lastFind = useRef(0);
  const foundRef = useRef<number[]>([]);
  const stats = useRef({ found: 0, total: 0, wrongTaps: 0, rts: [] as number[] });
  const cancelLimit = useRef<(() => void) | null>(null);

  const round = rounds[index];

  const next = () => {
    const n = index + 1;
    if (n >= rounds.length) {
      const st = stats.current;
      onFinish({
        correct: st.found,
        total: st.total,
        accuracy: accuracyOf(st.found, st.total, st.wrongTaps),
        durationMs: clock.elapsed(),
        reactionTimesMs: st.rts,
        details: { wrongTaps: st.wrongTaps },
      });
      return;
    }
    foundRef.current = [];
    setFound([]);
    setFlash(null);
    setReveal(false);
    setIndex(n);
  };

  const endRound = () => {
    cancelLimit.current?.();
    stats.current.total += round.diffs.length;
    setReveal(true);
    clock.after(foundRef.current.length === round.diffs.length ? 900 : 1800, next);
  };

  useEffect(() => {
    onProgress?.(index, rounds.length);
    lastFind.current = clock.elapsed();
    cancelLimit.current = clock.after(params.limitMs, endRound);
    return () => cancelLimit.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const tap = (i: number) => {
    if (reveal || foundRef.current.includes(i)) return;
    if (round.diffs.includes(i)) {
      cue.correct();
      const now = clock.elapsed();
      stats.current.rts.push(now - lastFind.current);
      lastFind.current = now;
      stats.current.found++;
      foundRef.current = [...foundRef.current, i];
      setFound(foundRef.current);
      if (foundRef.current.length === round.diffs.length) endRound();
    } else {
      cue.wrong();
      stats.current.wrongTaps++;
      setFlash(i);
      clock.after(450, () => setFlash((f) => (f === i ? null : f)));
    }
  };

  const panel = Math.max(150, Math.min(area.width, (area.height - RESERVED) / 2));
  const cell = Math.floor(panel / round.grid);
  const left = round.diffs.length - found.length;

  const renderPanel = (cells: Cell[], interactive: boolean) => (
    <View
      style={[styles.panel, { width: cell * round.grid + 8, borderRadius: radius.md, backgroundColor: c.surface, borderColor: c.border }]}
      accessible={!interactive}
      accessibilityLabel={interactive ? undefined : s.original}
      testID={interactive ? 'sd-bottom' : 'sd-top'}
    >
      {cells.map((item, i) => {
        const isFound = found.includes(i);
        const missed = reveal && !isFound && round.diffs.includes(i);
        const wrong = interactive && flash === i;
        const ring = isFound ? c.success : missed ? accent.color : wrong ? c.miss : 'transparent';
        const content = (
          <View style={[styles.cell, { width: cell, height: cell, borderColor: ring, borderRadius: cell / 2 }]}>
            {item ? <Shape kind={item.kind} color={c.game[item.color]} size={cell - 14} rotation={item.rotation} scale={0.72} /> : null}
            {interactive && (isFound || wrong) ? (
              <View style={styles.badge}>
                <Icon name={isFound ? 'checkCircle' : 'xCircle'} size={14} color={isFound ? c.success : c.miss} />
              </View>
            ) : null}
          </View>
        );
        return interactive ? (
          <Pressable key={i} testID={`sd-cell-${i}`} accessibilityRole="button" accessibilityLabel={`${s.spot} ${i + 1}`} onPress={() => tap(i)}>
            {content}
          </Pressable>
        ) : (
          <View key={i}>{content}</View>
        );
      })}
    </View>
  );

  return (
    <View style={[styles.flex, { gap: space.sm }]}>
      <Hint tone={left === 0 ? 'success' : 'muted'}>{left === 0 ? s.allFound : s.prompt(left)}</Hint>
      <View style={[styles.flex, styles.center, { gap: space.sm }]}>
        {renderPanel(round.top, false)}
        {renderPanel(round.bottom, true)}
      </View>
      <Button label={t('game.giveUp')} variant="ghost" icon="eye" onPress={() => !reveal && endRound()} disabled={reveal} testID="sd-show" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  panel: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, padding: 3 },
  cell: { alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  badge: { position: 'absolute', top: 0, end: 0 },
});
