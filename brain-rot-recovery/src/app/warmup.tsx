import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';

import { availableGames } from '@/core/entitlements';
import { CATALOG } from '@/core/catalog';
import { hashSeed } from '@/core/rng';
import { useToday } from '@/features/hooks';
import { useGameClock } from '@/games/kit/useGameClock';
import { getGame, isRegistered } from '@/games/registry';
import { useT } from '@/i18n';
import { entitlements } from '@/state/store';
import { useTheme } from '@/theme';
import { Button, Card, Header, Icon, Screen, Text } from '@/ui';

const BREATHS = 3;
const HALF_MS = 4000;

/** Before work or study: three slow breaths, then one short focus exercise. */
export default function WarmupScreen() {
  const { t, pick } = useT();
  const { c, space, reduceMotion } = useTheme();
  const day = useToday();
  const [stage, setStage] = useState<'breath' | 'exercise' | 'ready'>('breath');
  const [step, setStep] = useState(0); // 0..BREATHS*2-1 (even = in, odd = out)
  const { after } = useGameClock(stage !== 'breath');
  const scale = useRef(new Animated.Value(0.6)).current;

  // A focus exercise that changes daily.
  const gameId = useMemo(() => {
    const pool = availableGames(entitlements()).filter((g) => isRegistered(g) && (CATALOG[g].skill === 'focus' || CATALOG[g].skill === 'deep') && CATALOG[g].estSeconds <= 150);
    return pool.length ? pool[hashSeed(`warmup:${day}`) % pool.length] : null;
  }, [day]);

  useEffect(() => {
    if (stage !== 'breath') return;
    if (step >= BREATHS * 2) {
      setStage('exercise');
      return;
    }
    const inhale = step % 2 === 0;
    if (!reduceMotion) {
      Animated.timing(scale, { toValue: inhale ? 1 : 0.6, duration: HALF_MS, easing: Easing.inOut(Easing.sin), useNativeDriver: true }).start();
    }
    return after(HALF_MS, () => setStep((s) => s + 1));
  }, [stage, step, reduceMotion, scale, after]);

  if (stage === 'ready') {
    return (
      <Screen header={<Header title={t('warmup.title')} />} footer={<Button label={t('common.done')} onPress={() => router.back()} testID="warmup-done" />}>
        <View style={{ alignItems: 'center', gap: space.lg, paddingTop: space.xxl }}>
          <Icon name="checkCircle" size={56} color={c.primary} />
          <Text variant="title" center accessibilityRole="header">
            {t('warmup.doneTitle')}
          </Text>
          <Text muted center>
            {t('warmup.doneBody')}
          </Text>
        </View>
      </Screen>
    );
  }

  if (stage === 'exercise') {
    const mod = gameId ? getGame(gameId) : null;
    return (
      <Screen
        header={<Header title={t('warmup.title')} />}
        footer={
          <View style={{ gap: space.sm }}>
            {gameId ? (
              <Button
                label={t('warmup.start')}
                icon="play"
                testID="warmup-start"
                onPress={() => {
                  setStage('ready');
                  router.push({ pathname: '/game/[id]', params: { id: gameId, context: 'warmup' } });
                }}
              />
            ) : null}
            <Button label={t('common.skip')} variant="ghost" onPress={() => setStage('ready')} />
          </View>
        }
      >
        <Text variant="title" accessibilityRole="header">
          {t('warmup.exerciseTitle')}
        </Text>
        {mod ? (
          <Card style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
            <Icon name={mod.icon} color={c.skill[CATALOG[mod.id].skill]} size={28} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{pick(mod.strings).name}</Text>
              <Text variant="caption" muted>
                {pick(mod.strings).tagline}
              </Text>
            </View>
          </Card>
        ) : null}
        <Card tone="alt" style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <Icon name="bellOff" color={c.primary} />
          <Text variant="caption" style={{ flex: 1 }}>
            {t('wellness.tips.notifications')}
          </Text>
        </Card>
      </Screen>
    );
  }

  const inhale = step % 2 === 0;
  return (
    <Screen
      scroll={false}
      header={<Header title={t('warmup.title')} />}
      footer={<Button label={t('warmup.skipBreath')} variant="ghost" onPress={() => setStage('exercise')} testID="warmup-skip" />}
    >
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xl }}>
        <Text muted center>
          {t('warmup.intro')}
        </Text>
        <View style={{ width: 240, height: 240, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View
            style={{
              position: 'absolute',
              width: 240,
              height: 240,
              borderRadius: 120,
              backgroundColor: c.primarySoft,
              transform: [{ scale: reduceMotion ? 1 : scale }],
            }}
          />
          <Text variant="title" color={c.primary} accessibilityLiveRegion="polite" testID="warmup-phase">
            {inhale ? t('warmup.breathIn') : t('warmup.breathOut')}
          </Text>
        </View>
        <Text variant="caption" muted style={{ writingDirection: 'ltr' }}>
          {`${Math.min(BREATHS, Math.floor(step / 2) + 1)}/${BREATHS}`}
        </Text>
      </View>
    </Screen>
  );
}
