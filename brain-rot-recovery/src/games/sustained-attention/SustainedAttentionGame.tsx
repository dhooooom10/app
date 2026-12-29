import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { fontFamily, useTheme } from '@/theme';
import { Text, haptic } from '@/ui';

import { Stage, useGameClock, useOnce } from '../kit';
import type { GameProps } from '../types';
import { displayChar, makeStream, paramsFor, score, type Mode } from './engine';
import { strings } from './strings';

export function SustainedAttentionGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, radius, space } = useTheme();
  const { pick, lang } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const stream = useMemo(() => makeStream(params, seed), [params, seed]);
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);

  const [index, setIndex] = useState(-1);
  const [visible, setVisible] = useState(false);
  const current = useRef(-1);
  const tapped = useRef<boolean[]>([]);
  const lastPressIn = useRef(-Infinity);
  const progressRef = useRef(onProgress);
  useEffect(() => {
    progressRef.current = onProgress;
  }, [onProgress]);

  // Each onset schedules its own hide + the next onset, so the rhythm never drifts
  // and pausing (which freezes the clock) simply holds the stream where it is.
  const present = (i: number) => {
    current.current = i;
    if (i >= stream.length) {
      setVisible(false);
      const sc = score(stream, tapped.current);
      finish({
        correct: sc.correct,
        total: sc.total,
        accuracy: sc.accuracy,
        durationMs: clock.elapsed(),
        details: { hits: sc.hits, misses: sc.misses, falseAlarms: sc.falseAlarms, correctRejections: sc.correctRejections },
      });
      return;
    }
    setIndex(i);
    setVisible(true);
    progressRef.current?.(i, stream.length);
    clock.after(params.visibleMs, () => setVisible(false));
    clock.after(params.soaMs, () => present(i + 1));
  };

  useEffect(() => {
    progressRef.current?.(0, stream.length);
    return clock.after(params.leadMs, () => present(0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const respond = () => {
    const i = current.current;
    if (i < 0 || i >= stream.length || tapped.current[i]) return;
    tapped.current[i] = true;
    haptic.tap();
  };

  const ruleText = ({ x: s.ruleX, ax: s.ruleAX, sart: s.ruleSART } as Record<Mode, string>)[params.mode];
  const charSize = Math.max(64, Math.min(120, Math.round(area.height * 0.22)));
  const started = index >= 0;

  return (
    <Stage
      prompt={
        <Text variant="heading" center testID="sa-rule">
          {ruleText}
        </Text>
      }
    >
      <Pressable
        testID="sa-tap"
        accessibilityRole="button"
        accessibilityLabel={s.tapArea}
        accessibilityHint={s.tapHint}
        // Respond on touch-down (more precise); onPress covers screen-reader activation.
        onPressIn={() => {
          lastPressIn.current = clock.elapsed();
          respond();
        }}
        onPress={() => {
          if (clock.elapsed() - lastPressIn.current > 1000) respond();
        }}
        style={({ pressed }) => [
          styles.tapArea,
          {
            borderRadius: radius.lg,
            borderColor: pressed ? c.textMuted : c.border,
            backgroundColor: pressed ? c.surfaceAlt : c.surface,
            padding: space.lg,
          },
        ]}
      >
        {started ? (
          <View style={styles.center}>
            {visible ? (
              <Text
                testID="sa-stimulus"
                accessibilityLiveRegion="polite"
                style={{ fontSize: charSize, lineHeight: Math.round(charSize * 1.25), fontFamily: fontFamily.bold, color: c.text, writingDirection: 'ltr' }}
              >
                {displayChar(stream[index].char, lang)}
              </Text>
            ) : (
              <View style={[styles.fixation, { backgroundColor: c.border }]} />
            )}
          </View>
        ) : (
          // The rule is already the prompt above, so the panel only says to get ready.
          <View style={[styles.center, { gap: space.md }]}>
            <Text variant="title" center muted testID="sa-ready">
              {s.getReady}
            </Text>
          </View>
        )}
      </Pressable>
    </Stage>
  );
}

const styles = StyleSheet.create({
  tapArea: { flex: 1, alignSelf: 'stretch', borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  fixation: { width: 10, height: 10, borderRadius: 5 },
});
