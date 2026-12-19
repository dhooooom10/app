import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, View } from 'react-native';

import {
  FOCUS_DURATIONS_MIN,
  focusElapsed,
  focusRemaining,
  formatClock,
  isFocusComplete,
  pauseFocus,
  resumeFocus,
  startFocus,
  type ActiveFocus,
} from '@/features/focusTimer';
import { useT } from '@/i18n';
import { getActiveFocus, recordFocusSession, setActiveFocus } from '@/state/store';
import { useTheme } from '@/theme';
import { Button, Card, ConfirmDialog, Header, Icon, OptionCard, ProgressRing, Screen, Text } from '@/ui';

type Ended = { minutes: number; completed: boolean };

/**
 * A plain focus timer for real-world work. It counts wall-clock time, keeps
 * running in the background and resumes after the app is closed.
 */
export default function FocusSessionScreen() {
  const { t } = useT();
  const { c, space, reduceMotion } = useTheme();
  const [minutes, setMinutes] = useState<number>(25);
  const [session, setSession] = useState<ActiveFocus | null>(() => getActiveFocus());
  const [now, setNow] = useState(() => Date.now());
  const [ended, setEnded] = useState<Ended | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const finishing = useRef(false);

  const finish = useCallback((s: ActiveFocus, completed: boolean, at: number) => {
    if (finishing.current) return;
    finishing.current = true;
    const actualMs = completed ? s.plannedMs : focusElapsed(s, at);
    if (actualMs >= 60_000 || completed) recordFocusSession({ startedAt: s.startedAt, plannedMs: s.plannedMs, actualMs, completed });
    setActiveFocus(null);
    setSession(null);
    setEnded({ minutes: Math.floor(actualMs / 60000), completed });
  }, []);

  // Tick once a second while running; also re-check when the app comes back.
  useEffect(() => {
    if (!session || session.pausedAt !== null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') setNow(Date.now());
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [session]);

  useEffect(() => {
    if (session && isFocusComplete(session, now)) finish(session, true, now);
  }, [session, now, finish]);

  // Calm breathing circle (static when motion is reduced).
  const [pulse] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!session || session.pausedAt !== null || reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [session, reduceMotion, pulse]);

  if (ended) {
    return (
      <Screen header={<Header title={t('focusSession.title')} />} footer={<Button label={t('common.done')} onPress={() => router.back()} testID="focus-done" />}>
        <View style={{ alignItems: 'center', gap: space.lg, paddingTop: space.xxl }}>
          <Icon name={ended.completed ? 'checkCircle' : 'clock'} size={56} color={c.primary} />
          <Text variant="title" center accessibilityRole="header">
            {t(ended.completed ? 'focusSession.doneTitle' : 'focusSession.endedTitle')}
          </Text>
          <Text muted center>
            {t(ended.completed ? 'focusSession.doneBody' : 'focusSession.endedBody', { n: ended.minutes })}
          </Text>
        </View>
      </Screen>
    );
  }

  if (!session) {
    return (
      <Screen
        header={<Header title={t('focusSession.title')} />}
        footer={
          <Button
            label={t('common.start')}
            icon="play"
            testID="focus-start"
            onPress={() => {
              const s = startFocus(minutes * 60_000, Date.now());
              setActiveFocus(s);
              finishing.current = false;
              setNow(Date.now());
              setSession(s);
            }}
          />
        }
      >
        <Text variant="heading" accessibilityRole="header">
          {t('focusSession.choose')}
        </Text>
        <View style={{ gap: space.sm }} accessibilityRole="radiogroup">
          {FOCUS_DURATIONS_MIN.map((m) => (
            <OptionCard key={m} title={t('common.minutes', { count: m })} selected={minutes === m} onPress={() => setMinutes(m)} icon="timer" testID={`focus-${m}`} />
          ))}
        </View>
        <Card tone="alt" style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <Icon name="bellOff" color={c.primary} />
          <Text variant="caption" style={{ flex: 1 }}>
            {t('focusSession.dndTip')}
          </Text>
        </Card>
      </Screen>
    );
  }

  const remaining = focusRemaining(session, now);
  const paused = session.pausedAt !== null;
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] });

  return (
    <Screen
      scroll={false}
      header={<Header title={t('focusSession.title')} showBack={false} />}
      footer={
        <View style={{ gap: space.sm }}>
          <Button
            label={paused ? t('focusSession.resume') : t('focusSession.pause')}
            icon={paused ? 'play' : 'pause'}
            variant="secondary"
            testID="focus-toggle"
            onPress={() => {
              const at = Date.now();
              const next = paused ? resumeFocus(session, at) : pauseFocus(session, at);
              setActiveFocus(next);
              setSession(next);
              setNow(at);
            }}
          />
          <Button label={t('focusSession.endEarly')} variant="ghost" onPress={() => setConfirmEnd(true)} testID="focus-end" />
        </View>
      }
    >
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xl }}>
        <Text variant="heading" center>
          {paused ? t('game.paused') : t('focusSession.running')}
        </Text>
        <ProgressRing value={1 - remaining / session.plannedMs} size={240} stroke={12}>
          <Animated.View
            style={{ position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: c.primarySoft, transform: [{ scale }] }}
          />
          <Text variant="display" style={{ writingDirection: 'ltr' }} accessibilityLabel={`${formatClock(remaining)} ${t('focusSession.remaining')}`} testID="focus-clock">
            {formatClock(remaining)}
          </Text>
          <Text variant="caption" muted>
            {t('focusSession.remaining')}
          </Text>
        </ProgressRing>
        {!paused ? (
          <Text variant="caption" muted center>
            {t('focusSession.breathe')}
          </Text>
        ) : null}
      </View>
      <ConfirmDialog
        visible={confirmEnd}
        title={t('focusSession.endEarly')}
        body={t('focusSession.endConfirm')}
        confirmLabel={t('focusSession.endEarly')}
        cancelLabel={t('focusSession.keepGoing')}
        onCancel={() => setConfirmEnd(false)}
        onConfirm={() => {
          setConfirmEnd(false);
          finish(session, false, Date.now());
        }}
      />
    </Screen>
  );
}
