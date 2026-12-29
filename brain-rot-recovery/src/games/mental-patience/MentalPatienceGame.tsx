import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { interpolate } from '@/i18n/core';
import { fontFamily, HIT, useTheme } from '@/theme';
import { Button, ConfirmDialog, Icon, Text } from '@/ui';

import { Hint, Stage, useGameClock, useOnce } from '../kit';
import type { GameProps } from '../types';
import { makePuzzle, paramsFor, peersOf, scorePlay } from './engine';
import { strings } from './strings';

const THICK = 3;
const THIN = 1;

type Status = 'playing' | 'solved' | 'revealed';

export function MentalPatienceGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, radius, space } = useTheme();
  const { pick, t, rtl } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const puzzle = useMemo(() => makePuzzle(params, seed), [params, seed]);
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);
  const n = puzzle.size;
  const empties = useMemo(() => puzzle.cells.filter((v) => v === 0).length, [puzzle]);

  const [entries, setEntries] = useState<number[]>(() => puzzle.cells.slice());
  const [selected, setSelected] = useState<number | null>(null);
  const [flagged, setFlagged] = useState<Set<number>>(() => new Set());
  const [status, setStatus] = useState<Status>('playing');
  const [message, setMessage] = useState<{ text: string; tone: 'muted' | 'success' | 'miss' }>({ text: s.pickCell, tone: 'muted' });
  const [confirmReveal, setConfirmReveal] = useState(false);
  const everFlagged = useRef(new Set<number>());
  const mistakes = useRef(0);
  const checks = useRef(0);

  const filled = entries.filter((v, i) => v !== 0 && puzzle.cells[i] === 0).length;

  const end = (gaveUp: boolean) => {
    const sc = scorePlay(empties, everFlagged.current.size, mistakes.current, gaveUp);
    finish({
      ...sc,
      durationMs: clock.elapsed(),
      details: { mistakes: mistakes.current, checks: checks.current, size: n, givens: n * n - empties },
    });
  };

  useEffect(() => {
    onProgress?.(filled, empties);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filled]);

  const put = (v: number) => {
    if (status !== 'playing' || selected === null || puzzle.cells[selected] !== 0) return;
    const next = entries.slice();
    next[selected] = v;
    setEntries(next);
    if (flagged.has(selected)) {
      const f = new Set(flagged);
      f.delete(selected);
      setFlagged(f);
    }
    // Solved as soon as every cell is right — no need to press Check.
    if (next.every((x, i) => x === puzzle.solution[i])) {
      setStatus('solved');
      setSelected(null);
      setMessage({ text: s.solved, tone: 'success' });
      clock.after(900, () => end(false));
    }
  };

  const check = () => {
    if (status !== 'playing') return;
    checks.current++;
    const wrong = entries
      .map((v, i) => (v !== 0 && puzzle.cells[i] === 0 && v !== puzzle.solution[i] ? i : -1))
      .filter((i) => i >= 0);
    const fresh = wrong.filter((i) => !flagged.has(i));
    mistakes.current += fresh.length;
    wrong.forEach((i) => everFlagged.current.add(i));
    setFlagged(new Set(wrong));
    setMessage(wrong.length ? { text: s.needsLook, tone: 'miss' } : { text: s.allGood, tone: 'success' });
  };

  const reveal = () => {
    setConfirmReveal(false);
    setStatus('revealed');
    setSelected(null);
    setFlagged(new Set());
    setEntries(puzzle.solution.slice());
    clock.after(1800, () => end(true));
  };

  // Layout: boxes separated by thick lines, cells by thin ones (drawn with gaps so they never flip in RTL).
  const bands = n / puzzle.boxRows;
  const stacks = n / puzzle.boxCols;
  const lines = (stacks - 1) * THICK + stacks * (puzzle.boxCols - 1) * THIN + 2 * THICK;
  const maxGrid = Math.min(area.width, area.height * 0.58, 460);
  const cellSize = Math.max(HIT, Math.floor((maxGrid - lines) / n));
  const fontSize = Math.round(cellSize * 0.5);
  const row = rtl ? 'row-reverse' : 'row';
  const selPeers = selected !== null ? new Set(peersOf(selected, puzzle)) : null;

  const renderCell = (i: number) => {
    const r = Math.floor(i / n);
    const col = i % n;
    const v = entries[i];
    const isGiven = puzzle.cells[i] !== 0;
    const isSel = selected === i;
    const isBad = flagged.has(i);
    const bg =
      status === 'solved'
        ? c.successSoft
        : isBad
          ? c.missSoft
          : isSel
            ? c.primarySoft
            : isGiven
              ? c.surfaceAlt
              : selPeers?.has(i)
                ? c.bg
                : c.surface;
    const color = isBad ? c.miss : isGiven ? c.text : status === 'revealed' ? c.textMuted : c.primary;
    const label = interpolate(s.cell, { r: r + 1, c: col + 1, v: v ? `${v}${isGiven ? ` (${s.given})` : ''}` : s.empty });
    return (
      <Pressable
        key={i}
        testID={`mp-cell-${r}-${col}`}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: isSel, disabled: isGiven || status !== 'playing' }}
        disabled={isGiven || status !== 'playing'}
        onPress={() => setSelected(i)}
        style={[styles.cell, { width: cellSize, height: cellSize, backgroundColor: bg, borderColor: isSel ? c.primary : 'transparent' }]}
      >
        <Text style={{ fontSize, lineHeight: Math.round(fontSize * 1.3), fontFamily: isGiven ? fontFamily.bold : fontFamily.medium, color }}>{v ? String(v) : ''}</Text>
      </Pressable>
    );
  };

  const digits = Array.from({ length: n }, (_, k) => k + 1);
  const playing = status === 'playing';

  return (
    <Stage
      prompt={<Hint tone={message.tone}>{message.text}</Hint>}
      answers={
        <View style={{ gap: space.sm }}>
          <View style={[styles.row, { flexDirection: row, gap: space.xs }]}>
            {digits.map((d) => (
              <Pressable
                key={d}
                testID={`mp-num-${d}`}
                accessibilityRole="button"
                accessibilityLabel={interpolate(s.numberLabel, { n: d })}
                disabled={!playing || selected === null}
                onPress={() => put(d)}
                style={({ pressed }) => [
                  styles.key,
                  {
                    borderRadius: radius.md,
                    backgroundColor: c.surface,
                    borderColor: c.border,
                    opacity: !playing || selected === null ? 0.5 : pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Text variant="title">{String(d)}</Text>
              </Pressable>
            ))}
          </View>
          <View style={[styles.row, { flexDirection: row, gap: space.sm }]}>
            <Pressable
              testID="mp-erase"
              accessibilityRole="button"
              accessibilityLabel={s.erase}
              disabled={!playing || selected === null}
              onPress={() => put(0)}
              style={({ pressed }) => [
                styles.key,
                styles.wide,
                { borderRadius: radius.md, backgroundColor: c.surface, borderColor: c.border, opacity: !playing || selected === null ? 0.5 : pressed ? 0.75 : 1 },
              ]}
            >
              <Icon name="delete" color={c.text} physical />
            </Pressable>
            <Button testID="mp-check" label={s.check} icon="check" onPress={check} disabled={!playing || filled === 0} size="md" style={styles.wide} />
          </View>
          <Button testID="mp-reveal" label={t('game.giveUp')} variant="ghost" size="md" onPress={() => setConfirmReveal(true)} disabled={!playing} />
          <ConfirmDialog
            visible={confirmReveal}
            title={s.revealTitle}
            body={s.revealBody}
            confirmLabel={t('game.giveUp')}
            cancelLabel={s.keepTrying}
            onConfirm={reveal}
            onCancel={() => setConfirmReveal(false)}
          />
        </View>
      }
    >
      <View
        testID="mp-grid"
        style={{ backgroundColor: c.textMuted, padding: THICK, gap: THICK, borderRadius: radius.sm, alignSelf: 'center' }}
      >
        {Array.from({ length: bands }, (_, b) => (
          <View key={b} style={{ flexDirection: row, gap: THICK }}>
            {Array.from({ length: stacks }, (_, st) => (
              <View key={st} style={{ backgroundColor: c.border, gap: THIN }}>
                {Array.from({ length: puzzle.boxRows }, (_, dr) => (
                  <View key={dr} style={{ flexDirection: row, gap: THIN }}>
                    {Array.from({ length: puzzle.boxCols }, (_, dc) => renderCell((b * puzzle.boxRows + dr) * n + st * puzzle.boxCols + dc))}
                  </View>
                ))}
              </View>
            ))}
          </View>
        ))}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  row: { justifyContent: 'center' },
  cell: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  key: { flex: 1, minHeight: Math.max(HIT, 52), alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  wide: { flex: 1 },
});
