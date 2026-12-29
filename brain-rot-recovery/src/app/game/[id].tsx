import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';

import type { AchievementId } from '@/core/achievements';
import { minutesOn } from '@/core/analytics';
import { today, toLocalDate } from '@/core/dates';
import { PREMIUM_ENABLED } from '@/core/entitlements';
import { allowance, gate } from '@/core/monetization';
import { planProgress } from '@/core/plan';
import type { GameId, PlayContext } from '@/core/types';
import { afterResult, onFreeGameStart } from '@/features/monetization';
import { GameResultView, type ResultAction } from '@/games/GameResultView';
import { GameShell } from '@/games/GameShell';
import { GateView } from '@/games/GateView';
import { isRegistered } from '@/games/registry';
import { useT } from '@/i18n';
import { currentLevel, ensurePlan, useApp, type RecordSummary } from '@/state/store';
import { Button, EmptyState, Screen } from '@/ui';

type Params = { id: string; context?: string; slot?: string };

export default function GameScreen() {
  const params = useLocalSearchParams<Params>();
  const { t } = useT();
  const context: PlayContext = params.context === 'training' || params.context === 'warmup' ? params.context : 'free';
  const [round, setRound] = useState(0);
  const [done, setDone] = useState<{ summary: RecordSummary; badges: AchievementId[] } | null>(null);

  const id = params.id;
  const valid = typeof id === 'string' && isRegistered(id);
  // The plan day is fixed when the game opens, even if midnight passes mid-game.
  const [day] = useState(() => toLocalDate(Date.now()));
  const plan = useMemo(() => {
    if (!valid || context !== 'training') return null;
    const p = ensurePlan(day);
    const slot = Number(params.slot);
    return Number.isInteger(slot) && slot >= 0 && slot < p.slots.length ? { date: day, slot, size: p.slots.length } : null;
  }, [valid, context, day, params.slot]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const level = useMemo(() => (valid ? currentLevel(id) : 1), [valid, id, round]);

  // The free version (core/monetization): a buy opens the game at once; a yearly plan ending never stops a game midway.
  const premiumNow = useApp((s) => s.premiumActive);
  const [premium, setPremium] = useState(premiumNow);
  if (premiumNow && !premium) setPremium(true);
  const [extraGames, setExtraGames] = useState(0);
  const verdict = useMemo(() => {
    if (!valid) return { ok: true as const };
    const s = useApp.getState();
    return gate({ gameId: id, context, monetized: PREMIUM_ENABLED, premium, results: s.results, monetization: s.monetization, day: today() });
    // Asked again for each new round ("Play again") and after a rewarded ad adds a game.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valid, id, context, premium, round, extraGames]);
  const playing = valid && !done && verdict.ok;
  useEffect(() => {
    if (playing) onFreeGameStart(context);
  }, [playing, round, context]);

  if (!valid) {
    return (
      <Screen>
        <EmptyState icon="info" title={t('common.noData')} action={<Button label={t('common.back')} onPress={() => router.back()} />} />
      </Screen>
    );
  }

  if (!verdict.ok && !done) return <GateView reason={verdict.reason} onExtraGame={() => setExtraGames((n) => n + 1)} />;

  if (done) {
    const state = useApp.getState();
    const minutesToday = minutesOn(state.results, day);
    const actions: ResultAction[] = [];
    let heading: string | undefined;
    let note: string | undefined;
    let suggestion: { gameId: GameId; onPress: () => void } | undefined;
    if (context === 'training' && plan) {
      const p = ensurePlan(day);
      const prog = planProgress(p, state.results);
      if (prog.next !== null) {
        const next = prog.next;
        actions.push({
          label: t('results.nextExercise'),
          testID: 'result-next',
          onPress: () => router.replace({ pathname: '/game/[id]', params: { id: p.slots[next].gameId, context: 'training', slot: String(next) } }),
        });
        actions.push({ label: t('results.backHome'), variant: 'secondary', onPress: () => router.replace('/(tabs)') });
      } else {
        heading = t('results.trainingComplete');
        note = t('results.dayDone');
        actions.push({ label: t('results.finishTraining'), testID: 'result-finish', onPress: () => router.replace('/(tabs)') });
      }
    } else if (context === 'warmup') {
      actions.push({ label: t('common.done'), testID: 'result-done', onPress: () => router.back() });
    } else {
      // Leaving a free game's result may show a full-screen ad first (every third free game, never on the install day).
      actions.push({
        label: t('results.playAgain'),
        testID: 'result-again',
        onPress: () =>
          afterResult(context, () => {
            setDone(null);
            setRound((r) => r + 1);
          }),
      });
      actions.push({ label: t('results.backToGames'), variant: 'secondary', onPress: () => afterResult(context, () => router.back()) });
      if (PREMIUM_ENABLED && !premiumNow) note = t('games.freeLeft', { count: allowance(state.results, state.monetization, today()).left });
      // Free play: if today's plan still has a game left, offer it, without pushing.
      const p = state.plans[day];
      const next = p ? planProgress(p, state.results).next : null;
      if (p && next !== null && p.slots[next].gameId !== id) {
        suggestion = {
          gameId: p.slots[next].gameId,
          onPress: () =>
            afterResult(context, () =>
              router.replace({ pathname: '/game/[id]', params: { id: p.slots[next].gameId, context: 'training', slot: String(next) } }),
            ),
        };
      }
    }
    return (
      <GameResultView
        summary={done.summary}
        badges={done.badges}
        actions={actions}
        heading={heading}
        note={note}
        suggestion={suggestion}
        breakHint={minutesToday >= state.settings.dailyGoalMinutes * 2}
      />
    );
  }

  return (
    <GameShell
      key={round}
      gameId={id}
      level={level}
      context={context}
      short={context === 'warmup'}
      plan={plan}
      onComplete={(summary, badges) => setDone({ summary, badges })}
      onExit={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
    />
  );
}
