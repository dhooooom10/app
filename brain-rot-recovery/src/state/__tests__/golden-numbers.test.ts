import { ALL_GAMES, CATALOG } from '@/core/catalog';
import { toLocalDate } from '@/core/dates';
import { levelFromXp, xpForLevel } from '@/core/levels';
import { createRng } from '@/core/rng';
import { evaluate, pointsFor, resultIndex, xpFor } from '@/core/scoring';
import type { GameId, GameOutcome } from '@/core/types';
import { openNodeDriver } from '@/test-utils/nodeDriver';

import { DEFAULT_SETTINGS } from '../models';
import { currentLevel, ensurePlan, initApp, recordFocusSession, recordResult, resetStoreForTests, selectDerived, updateProfile, updateSettings, useApp } from '../store';

/**
 * Guard for the visual redesign: freezes every number the app computes (scores,
 * levels, XP, streaks, achievements, personal bests) for a fixed 3-week history
 * played through the real store and SQLite. A UI change must never move these.
 * If a snapshot changes, the change is to game logic and needs an explicit,
 * documented decision; do not just update the snapshot.
 */

const START = new Date(2026, 10, 2, 9, 0, 0).getTime(); // Monday 2 Nov 2026, 09:00 local
const DAY_MS = 86_400_000;
// Days without any training (exercise the streak's one rest day and a real break).
const SKIPPED = new Set([4, 9, 10, 16]);

function outcomeFor(gameId: GameId, rng: ReturnType<typeof createRng>, skill: number): GameOutcome {
  const total = rng.int(8, 20);
  const correct = Math.min(total, Math.round(total * Math.min(1, 0.35 + skill * 0.5 + rng.next() * 0.25)));
  const meta = CATALOG[gameId];
  const reactionTimesMs = meta.rtRangeMs ? Array.from({ length: correct }, () => rng.int(meta.rtRangeMs![0], meta.rtRangeMs![1])) : undefined;
  return { correct, total, durationMs: rng.int(45, meta.estSeconds) * 1000, ...(reactionTimesMs ? { reactionTimesMs } : {}) };
}

describe('golden numbers (must not change with the redesign)', () => {
  afterEach(() => resetStoreForTests());

  it('scoring primitives are unchanged', () => {
    const rows: string[] = [];
    for (const meta of ALL_GAMES) {
      for (const level of [1, 4, 7, 10]) {
        for (const timeScale of [1, 1.5]) {
          const outcome: GameOutcome = {
            correct: 7,
            total: 10,
            durationMs: 60_000,
            ...(meta.rtRangeMs ? { reactionTimesMs: Array(7).fill(Math.round((meta.rtRangeMs[0] + meta.rtRangeMs[1]) / 2)) } : {}),
          };
          const ev = evaluate(meta, outcome, level, timeScale);
          rows.push(`${meta.id} L${level} t${timeScale}: acc=${ev.accuracy.toFixed(4)} perf=${ev.performance.toFixed(4)} pts=${pointsFor(ev.performance, level)} idx=${resultIndex(level, ev.performance)}`);
        }
      }
    }
    for (const perf of [0, 0.3, 0.6, 0.9, 1]) for (const before of [0, 10, 30]) rows.push(`xp perf=${perf} before=${before}: ${xpFor(perf, before, 15)}`);
    for (let n = 1; n <= 12; n++) rows.push(`xpForLevel(${n}) = ${xpForLevel(n)}`);
    for (const xp of [0, 49, 100, 299, 300, 1234, 5000]) rows.push(`levelFromXp(${xp}) = ${JSON.stringify(levelFromXp(xp))}`);
    expect(rows.join('\n')).toMatchSnapshot();
  });

  it('a three-week history produces the same scores, levels, XP, streaks and badges', () => {
    initApp(openNodeDriver(), { language: 'en' });
    updateProfile({ ageGroup: 'adult', onboarded: true, assessmentDone: true, baselineLevels: { focus: 2, memory: 3, logic: 2, speed: 1, deep: 2 } });
    // The history was recorded with a 15-minute goal (5 exercises a day); pinned so a new default does not move it.
    updateSettings({ dailyGoalMinutes: 15 });
    const rng = createRng(2026);
    const daily: string[] = [];
    const plays: string[] = [];

    for (let d = 0; d < 21; d++) {
      const morning = START + d * DAY_MS;
      const day = toLocalDate(morning);
      if (!SKIPPED.has(d)) {
        const plan = ensurePlan(day);
        // Some days the plan is finished, some days only partly.
        const slots = d % 3 === 2 ? plan.slots.length - 2 : plan.slots.length;
        let t = morning;
        for (let slot = 0; slot < slots; slot++) {
          const gameId = plan.slots[slot].gameId;
          t += 3 * 60_000;
          const level = currentLevel(gameId, t);
          const s = recordResult({ gameId, context: 'training', level, outcome: outcomeFor(gameId, rng, d / 21), plan: { date: day, slot, size: plan.slots.length }, now: t });
          plays.push(`${day} ${gameId} L${level}: score=${s.record.score} perf=${s.record.performance.toFixed(4)} xp=${s.record.xp} next=${s.levelAfter} pb=${s.isPersonalBest}`);
        }
        if (d % 4 === 1) {
          const gameId = ALL_GAMES[d % ALL_GAMES.length].id;
          t += 5 * 60_000;
          const level = currentLevel(gameId, t);
          const s = recordResult({ gameId, context: 'free', level, outcome: outcomeFor(gameId, rng, 0.8), now: t });
          plays.push(`${day} free ${gameId} L${level}: score=${s.record.score} xp=${s.record.xp} next=${s.levelAfter}`);
        }
        if (d % 5 === 0) recordFocusSession({ startedAt: morning + 6 * 3_600_000, plannedMs: 25 * 60_000, actualMs: (20 + d) * 60_000, completed: d % 10 === 0 });
      }
      const der = selectDerived(useApp.getState(), day);
      daily.push(
        `${day}: xp=${der.xp.base}+${der.xp.bonus} level=${der.level.level} streak=${der.streak.current}/${der.streak.longest} overall=${der.overall} games=${der.totalGames} min=${der.totalMinutes} focusMin=${der.focusMinutes}`,
      );
    }

    const der = selectDerived(useApp.getState(), toLocalDate(START + 20 * DAY_MS));
    const final = {
      scores: der.scores,
      overall: der.overall,
      xp: der.xp,
      level: der.level,
      streak: der.streak,
      personalBests: der.personalBests,
      playsByGame: der.playsByGame,
      levels: Object.fromEntries(Object.keys(der.adaptive).sort().map((id) => [id, currentLevel(id as GameId, START + 20 * DAY_MS)])),
      achievements: der.achievements.map((a) => `${a.id}: ${a.unlockedAt ? toLocalDate(a.unlockedAt) : `locked ${a.current}/${a.target}`}`),
      planDays: [...der.planDays].sort(),
    };
    expect(daily.join('\n')).toMatchSnapshot('daily');
    expect(plays.join('\n')).toMatchSnapshot('plays');
    expect(final).toMatchSnapshot('final');
  });
});

describe('daily goal default', () => {
  it('starts new players at 10 minutes, a plan of 4 exercises', () => {
    expect(DEFAULT_SETTINGS.dailyGoalMinutes).toBe(10);
    initApp(openNodeDriver(), { language: 'en' });
    updateProfile({ ageGroup: 'adult', onboarded: true });
    expect(useApp.getState().settings.dailyGoalMinutes).toBe(10);
    expect(ensurePlan(toLocalDate(START)).slots).toHaveLength(4);
    resetStoreForTests();
  });
});
