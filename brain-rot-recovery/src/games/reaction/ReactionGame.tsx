import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text, type IconName } from '@/ui';
import { haptic } from '@/ui/haptics';

import { useGameClock } from '../kit';
import type { GameProps } from '../types';
import { makeTrials, paramsFor, type Side } from './engine';
import { strings } from './strings';

type Phase = 'wait' | 'signal' | 'feedback';
type FeedbackKind = 'ok' | 'held' | 'tooSoon' | 'missed' | 'tappedNoGo' | 'wrongSide';

export function ReactionGame({ level, seed, timeScale, short, paused, onFinish, onProgress }: GameProps) {
  const { c, radius, space } = useTheme();
  const { pick, rtl } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const trials = useMemo(() => makeTrials(params, seed), [params, seed]);
  const clock = useGameClock(paused);

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('wait');
  const [feedback, setFeedback] = useState<{ kind: FeedbackKind; rt?: number } | null>(null);
  const signalAt = useRef(0);
  const phaseRef = useRef<Phase>('wait');
  const cancel = useRef<(() => void) | null>(null);
  const stats = useRef({ correct: 0, falseStarts: 0, misses: 0, commissions: 0, wrongSide: 0, rts: [] as number[] });

  const trial = trials[index];

  const advance = () => {
    const n = index + 1;
    if (n >= trials.length) {
      const st = stats.current;
      onFinish({
        correct: st.correct,
        total: trials.length,
        durationMs: clock.elapsed(),
        reactionTimesMs: st.rts,
        details: { falseStarts: st.falseStarts, misses: st.misses, commissions: st.commissions, wrongSide: st.wrongSide },
      });
      return;
    }
    setFeedback(null);
    setPhase('wait');
    setIndex(n);
  };

  const show = (kind: FeedbackKind, rt?: number) => {
    cancel.current?.();
    phaseRef.current = 'feedback';
    setPhase('feedback');
    setFeedback({ kind, rt });
    const ok = kind === 'ok' || kind === 'held';
    if (ok) {
      stats.current.correct++;
      haptic.success();
    } else haptic.error();
    clock.after(ok ? 700 : 1000, advance);
  };

  useEffect(() => {
    onProgress?.(index, trials.length);
    phaseRef.current = 'wait';
    cancel.current = clock.after(trial.waitMs, () => {
      signalAt.current = clock.elapsed();
      phaseRef.current = 'signal';
      setPhase('signal');
      cancel.current = clock.after(trial.go ? params.goWindowMs : params.noGoWindowMs, () => {
        if (trial.go) {
          stats.current.misses++;
          show('missed');
        } else show('held');
      });
    });
    return () => cancel.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const press = (side: Side | null) => {
    const p = phaseRef.current;
    if (p === 'feedback') return;
    if (p === 'wait') {
      stats.current.falseStarts++;
      show('tooSoon');
      return;
    }
    if (!trial.go) {
      stats.current.commissions++;
      show('tappedNoGo');
      return;
    }
    if (params.mode === 'choice' && side !== trial.side) {
      stats.current.wrongSide++;
      show('wrongSide');
      return;
    }
    const rt = Math.round(clock.elapsed() - signalAt.current);
    stats.current.rts.push(rt);
    show('ok', rt);
  };

  const look = (side: Side | null): { bg: string; fg: string; icon: IconName | null; label: string } => {
    if (phase === 'signal') {
      if (!trial.go) return { bg: c.danger, fg: c.textInverse, icon: 'xCircle', label: s.dontTap };
      if (params.mode !== 'choice' || side === trial.side) return { bg: c.success, fg: c.textInverse, icon: 'zap', label: s.tap };
      return { bg: c.surfaceAlt, fg: c.textMuted, icon: null, label: '' };
    }
    if (phase === 'feedback' && feedback) {
      // Choice mode: feedback appears once, on the side where the signal was (left for no-go).
      if (params.mode === 'choice' && side !== (trial.side ?? 'left')) return { bg: c.surface, fg: c.text, icon: null, label: '' };
      const ok = feedback.kind === 'ok' || feedback.kind === 'held';
      const label = feedback.kind === 'ok' ? s.ms(feedback.rt ?? 0) : feedback.kind === 'held' ? s.wellHeld : s[feedback.kind];
      return { bg: c.surface, fg: ok ? c.success : c.danger, icon: ok ? 'checkCircle' : 'xCircle', label };
    }
    return { bg: c.surfaceAlt, fg: c.textMuted, icon: 'hourglass', label: s.wait };
  };

  const zone = (side: Side | null, testID: string, a11y: string) => {
    const l = look(side);
    return (
      <Pressable
        key={testID}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={a11y}
        accessibilityHint={l.label || undefined}
        onPressIn={() => press(side)}
        style={[styles.zone, { backgroundColor: l.bg, borderRadius: radius.lg, gap: space.sm }]}
      >
        {l.icon ? <Icon name={l.icon} size={44} color={l.fg} /> : null}
        {l.label ? (
          <Text variant="title" color={l.fg} center style={{ writingDirection: feedback?.kind === 'ok' ? 'ltr' : undefined }} accessibilityLiveRegion="polite">
            {l.label}
          </Text>
        ) : null}
      </Pressable>
    );
  };

  if (params.mode !== 'choice') return <View style={styles.flex}>{zone(null, 'reaction-zone', s.zone)}</View>;
  // Physical halves: the left zone is always on the left.
  return (
    <View style={[styles.flex, { flexDirection: rtl ? 'row-reverse' : 'row', gap: space.sm }]}>
      {zone('left', 'reaction-left', s.leftZone)}
      {zone('right', 'reaction-right', s.rightZone)}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  zone: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
});
