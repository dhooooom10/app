import { skillScores } from '../analytics';
import { ALL_GAMES, CATALOG } from '../catalog';
import { availableGames, isUnlocked } from '../entitlements';
import { completedPlanDays, generatePlan, planProgress, slotsForGoal, swapOptions, swapSlot } from '../plan';
import type { GameId } from '../types';
import { makeResult } from '@/test-utils/factories';

const all = ALL_GAMES.map((g) => g.id);

describe('daily plan', () => {
  it('maps goals to 4–6 exercises (≈10–15+ minutes)', () => {
    expect(slotsForGoal(10)).toBe(4);
    expect(slotsForGoal(15)).toBe(5);
    expect(slotsForGoal(20)).toBe(6);
  });

  it('is deterministic for a day, ends with deep focus and has no duplicates', () => {
    for (const slotCount of [4, 5, 6]) {
      const input = { date: '2026-12-19', slotCount, scores: skillScores([]), results: [], available: all };
      const a = generatePlan(input);
      expect(generatePlan(input)).toEqual(a);
      expect(a.slots).toHaveLength(slotCount);
      expect(a.slots[a.slots.length - 1].skill).toBe('deep');
      expect(new Set(a.slots.map((s) => s.gameId)).size).toBe(slotCount);
      for (const s of a.slots) expect(CATALOG[s.gameId].skill).toBe(s.skill);
    }
  });

  it('prioritises an untrained skill and varies games across days', () => {
    const results = [
      makeResult({ gameId: 'color-focus', localDate: '2026-12-18', level: 6, performance: 1 }),
      makeResult({ gameId: 'number-memory', localDate: '2026-12-18', level: 6, performance: 1 }),
      makeResult({ gameId: 'reaction', localDate: '2026-12-18', level: 6, performance: 1 }),
    ];
    const plan = generatePlan({ date: '2026-12-19', slotCount: 4, scores: skillScores(results), results, available: all });
    expect(plan.slots.map((s) => s.skill)).toContain('logic'); // the only core skill never trained
    const yesterday = { date: '2026-12-18', slots: plan.slots };
    const next = generatePlan({ date: '2026-12-19', slotCount: 4, scores: skillScores(results), results, available: all, previousPlan: yesterday });
    const overlap = next.slots.filter((s) => yesterday.slots.some((y) => y.gameId === s.gameId));
    expect(overlap).toHaveLength(0);
  });

  it('tracks progress and supports swapping within a skill', () => {
    const plan = generatePlan({ date: '2026-12-19', slotCount: 4, scores: skillScores([]), results: [], available: all });
    const r = makeResult({ gameId: plan.slots[0].gameId, localDate: '2026-12-19', planDate: '2026-12-19', planSlot: 0, planSize: 4 });
    const p = planProgress(plan, [r]);
    expect(p).toMatchObject({ completed: 1, total: 4, next: 1 });
    const options = swapOptions(plan, 1, all);
    expect(options.length).toBeGreaterThan(0);
    const swapped = swapSlot(plan, 1, options[0]);
    expect(swapped.slots[1].gameId).toBe(options[0]);
    expect(swapped.slots[1].skill).toBe(plan.slots[1].skill);
  });

  it('detects completed plan days from results', () => {
    const rs = [0, 1, 2].map((slot) => makeResult({ localDate: '2026-12-19', planDate: '2026-12-19', planSlot: slot, planSize: 3 }));
    expect(completedPlanDays(rs).has('2026-12-19')).toBe(true);
    expect(completedPlanDays(rs.slice(0, 2)).size).toBe(0);
  });
});

describe('entitlements', () => {
  it('unlocks everything while premium is disabled', () => {
    expect(availableGames({ premiumEnabled: false, premiumActive: false })).toHaveLength(28);
  });
  it('keeps a full free plan possible when premium is enabled', () => {
    const free = availableGames({ premiumEnabled: true, premiumActive: false });
    expect(free).toHaveLength(15);
    expect(isUnlocked('moving-target' as GameId, { premiumEnabled: true, premiumActive: false })).toBe(false);
    const plan = generatePlan({ date: '2026-12-19', slotCount: 6, scores: skillScores([]), results: [], available: free });
    expect(plan.slots.every((s) => free.includes(s.gameId))).toBe(true);
  });
});
