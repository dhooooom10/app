import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text, type IconName } from '@/ui';

import { ChoiceButton, Hint, Shape, useGameClock, type ChoiceState, useGameAccent } from '../kit';
import type { GameProps } from '../types';
import { answerFor, makeSession, paramsFor, type Category, type Dim, type Side } from './engine';
import { strings } from './strings';

const DIM_ICON: Record<Dim, IconName> = { color: 'palette', shape: 'shapes', fill: 'circleDot' };

function CategoryIcon({ cat }: { cat: Category }) {
  const { c } = useTheme();
  switch (cat) {
    case 'blue':
    case 'orange':
      return <Shape kind="circle" color={c.game[cat]} size={26} />;
    case 'round':
      return <Shape kind="circle" color={c.text} size={26} outline />;
    case 'angular':
      return <Shape kind="triangle" color={c.text} size={26} outline />;
    case 'solid':
      return <Shape kind="square" color={c.text} size={26} />;
    case 'outline':
      return <Shape kind="square" color={c.text} size={26} outline />;
  }
}

export function ShapeSortGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, radius, space } = useTheme();
  const accent = useGameAccent();
  const { pick, t, rtl } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const session = useMemo(() => makeSession(params, seed), [params, seed]);
  const clock = useGameClock(paused);

  const [index, setIndex] = useState(0);
  const [banner, setBanner] = useState(false);
  const [feedback, setFeedback] = useState<{ choice: Side | null; ok: boolean } | null>(null);
  const shownAt = useRef(0);
  const live = useRef(false);
  const stats = useRef({ correct: 0, misses: 0, switchErrors: 0, rts: [] as number[] });
  const cancel = useRef<(() => void) | null>(null);

  const trial = session.trials[index];
  const answer = answerFor(session, trial);
  const total = session.trials.length;

  const advance = () => {
    const n = index + 1;
    if (n >= total) {
      onFinish({
        correct: stats.current.correct,
        total,
        durationMs: clock.elapsed(),
        reactionTimesMs: stats.current.rts,
        details: { misses: stats.current.misses, switchErrors: stats.current.switchErrors },
      });
      return;
    }
    setFeedback(null);
    setBanner(session.trials[n].switched);
    setIndex(n);
  };

  useEffect(() => {
    onProgress?.(index, total);
    live.current = false;
    const present = () => {
      live.current = true;
      shownAt.current = clock.elapsed();
      cancel.current = clock.after(params.limitMs, () => {
        live.current = false;
        stats.current.misses++;
        setFeedback({ choice: null, ok: false });
        clock.after(600, advance);
      });
    };
    if (trial.switched) {
      cancel.current = clock.after(params.bannerMs, () => {
        setBanner(false);
        present();
      });
    } else present();
    return () => cancel.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const choose = (side: Side) => {
    if (!live.current) return;
    live.current = false;
    cancel.current?.();
    const ok = side === answer;
    if (ok) {
      stats.current.correct++;
      stats.current.rts.push(clock.elapsed() - shownAt.current);
    } else if (trial.switched) stats.current.switchErrors++;
    setFeedback({ choice: side, ok });
    clock.after(ok ? 250 : 600, advance);
  };

  const stateOf = (side: Side): ChoiceState => {
    if (!feedback) return 'idle';
    if (side === answer) return 'correct';
    if (side === feedback.choice) return 'wrong';
    return 'dim';
  };

  const size = Math.min(150, Math.floor(area.width * 0.4));
  const bins = session.bins[trial.rule];

  return (
    <View style={[styles.flex, { gap: space.md }]}>
      <View
        style={[styles.rule, { backgroundColor: banner ? accent.soft : c.surfaceAlt, borderRadius: radius.md, padding: space.sm, gap: space.sm }]}
        accessibilityLiveRegion="polite"
        testID={`rule-${trial.rule}`}
      >
        <Icon name={DIM_ICON[trial.rule]} color={banner ? accent.color : c.text} />
        <Text variant="bodyStrong" color={banner ? accent.color : c.text}>
          {banner ? `${s.newRule}: ${s.dims[trial.rule]}` : s.sortBy(s.dims[trial.rule])}
        </Text>
      </View>
      <View style={[styles.flex, styles.center]}>
        {banner ? (
          <Icon name="refreshCw" size={48} color={accent.color} />
        ) : (
          <View testID="sort-stimulus">
            <Shape kind={trial.stim.kind} color={c.game[trial.stim.color]} size={size} outline={trial.stim.outline} strokeWidth={9} />
          </View>
        )}
        {feedback && feedback.choice === null ? <Hint tone="miss">{t('game.timeUp')}</Hint> : null}
      </View>
      {/* Bins are physical: the left bin is always on the left. */}
      <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', gap: space.sm }}>
        {(['left', 'right'] as const).map((side) => (
          <ChoiceButton
            key={side}
            testID={`bin-${side}`}
            onPress={() => choose(side)}
            state={stateOf(side)}
            accessibilityLabel={s.categories[bins[side]]}
            minHeight={96}
            style={styles.flex}
            disabled={banner}
          >
            <View style={[styles.center, { gap: 6 }]}>
              <CategoryIcon cat={bins[side]} />
              <Text variant="heading">{s.categories[bins[side]]}</Text>
            </View>
          </ChoiceButton>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  rule: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
