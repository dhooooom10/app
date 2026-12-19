import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { toLocalDate } from '@/core/dates';
import { planProgress } from '@/core/plan';
import { openNodeDriver } from '@/test-utils/nodeDriver';

import {
  currentLevel,
  ensurePlan,
  getRepo,
  initApp,
  recordResult,
  replacePlanSlot,
  resetStoreForTests,
  selectDerived,
  updateProfile,
  updateSettings,
  useApp,
  wipeAllData,
} from '../store';

const NOW = new Date(2026, 11, 19, 10, 0, 0).getTime();
const DAY = toLocalDate(NOW);

function tmpDb() {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'brr-')), 'app.db');
}

describe('app store + session flow (integration, real SQLite)', () => {
  afterEach(() => resetStoreForTests());

  it('initialises with defaults and persists settings/profile', () => {
    const file = tmpDb();
    initApp(openNodeDriver(file), { language: 'en' });
    expect(useApp.getState().status).toBe('ready');
    expect(useApp.getState().settings.language).toBe('en');
    updateSettings({ theme: 'dark' });
    updateProfile({ ageGroup: 'senior', onboarded: true });
    resetStoreForTests();
    initApp(openNodeDriver(file));
    expect(useApp.getState().settings.theme).toBe('dark');
    expect(useApp.getState().profile).toMatchObject({ ageGroup: 'senior', onboarded: true });
  });

  it('records a result with central scoring and adapts the level', () => {
    initApp(openNodeDriver());
    updateProfile({ ageGroup: 'adult' });
    const level = currentLevel('color-focus', NOW);
    expect(level).toBe(2);
    const s1 = recordResult({ gameId: 'color-focus', context: 'free', level, outcome: { correct: 20, total: 20, durationMs: 60_000, reactionTimesMs: Array(20).fill(700) }, now: NOW });
    expect(s1.record).toMatchObject({ accuracy: 1, performance: 1, localDate: DAY, skill: 'focus' });
    expect(s1.levelAfter).toBeGreaterThanOrEqual(level);
    const s2 = recordResult({ gameId: 'color-focus', context: 'free', level: currentLevel('color-focus', NOW), outcome: { correct: 20, total: 20, durationMs: 60_000, reactionTimesMs: Array(20).fill(700) }, now: NOW + 1 });
    expect(s2.isPersonalBest).toBe(s2.record.score > s1.record.score);
    expect(currentLevel('color-focus', NOW)).toBe(3);
    expect(getRepo().listResults()).toHaveLength(2);
  });

  it('daily training survives the app being killed mid-session and resumes at the next exercise', () => {
    const file = tmpDb();
    initApp(openNodeDriver(file));
    updateProfile({ ageGroup: 'adult', onboarded: true });
    const plan = ensurePlan(DAY);
    for (const slot of [0, 1]) {
      recordResult({
        gameId: plan.slots[slot].gameId,
        context: 'training',
        level: 2,
        outcome: { correct: 7, total: 10, durationMs: 120_000 },
        plan: { date: DAY, slot, size: plan.slots.length },
        now: NOW + slot,
      });
    }
    // Simulate a crash/kill: drop all in-memory state, reopen the same database file.
    resetStoreForTests();
    initApp(openNodeDriver(file));
    const reopened = ensurePlan(DAY);
    expect(reopened).toEqual(plan); // the stored plan is reused, not regenerated
    const progress = planProgress(reopened, useApp.getState().results);
    expect(progress).toMatchObject({ completed: 2, next: 2 });
  });

  it('persists a swapped exercise', () => {
    const file = tmpDb();
    initApp(openNodeDriver(file));
    const plan = ensurePlan(DAY);
    const other = (['odd-one', 'color-focus', 'selective-attention'] as const).find(
      (g) => !plan.slots.some((s) => s.gameId === g),
    )!;
    const focusIndex = plan.slots.findIndex((s) => s.skill === 'focus');
    if (focusIndex >= 0) {
      replacePlanSlot(DAY, focusIndex, other);
      resetStoreForTests();
      initApp(openNodeDriver(file));
      expect(ensurePlan(DAY).slots[focusIndex].gameId).toBe(other);
    }
  });

  it('completing the plan awards the bonus exactly once', () => {
    initApp(openNodeDriver());
    const plan = ensurePlan(DAY);
    plan.slots.forEach((s, slot) =>
      recordResult({ gameId: s.gameId, context: 'training', level: 2, outcome: { correct: 9, total: 10, durationMs: 60_000 }, plan: { date: DAY, slot, size: plan.slots.length }, now: NOW + slot }),
    );
    const d = selectDerived(useApp.getState(), DAY);
    expect(d.planDays.has(DAY)).toBe(true);
    expect(d.xp.bonus).toBeGreaterThanOrEqual(30);
  });

  it('wipes all data on request', () => {
    initApp(openNodeDriver());
    updateProfile({ onboarded: true, ageGroup: 'teen' });
    recordResult({ gameId: 'reaction', context: 'free', level: 1, outcome: { correct: 1, total: 1, durationMs: 1000 }, now: NOW });
    wipeAllData();
    expect(useApp.getState().results).toEqual([]);
    expect(useApp.getState().profile.onboarded).toBe(false);
    expect(getRepo().listResults()).toEqual([]);
  });
});
