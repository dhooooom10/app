import type { SkillScore } from './analytics';
import { CATALOG } from './catalog';
import { addDays, diffDays } from './dates';
import { createRng, hashSeed } from './rng';
import type { GameId, ResultRecord, Skill } from './types';

export interface PlanSlot {
  skill: Skill;
  gameId: GameId;
}

export interface DailyPlan {
  date: string;
  slots: PlanSlot[];
}

const CORE_SKILLS: Skill[] = ['focus', 'memory', 'logic', 'speed'];

/** Daily goal (minutes) → number of exercises. 4 × ~3 min ≈ 12 min. */
export function slotsForGoal(goalMinutes: number): number {
  if (goalMinutes <= 10) return 4;
  if (goalMinutes <= 15) return 5;
  return 6;
}

function lastPlayedMap(results: readonly ResultRecord[]): Map<GameId, string> {
  const m = new Map<GameId, string>();
  for (const r of results) m.set(r.gameId, r.localDate);
  return m;
}

function lastSkillDay(results: readonly ResultRecord[]): Map<Skill, string> {
  const m = new Map<Skill, string>();
  for (const r of results) m.set(r.skill, r.localDate);
  return m;
}

/**
 * Builds the plan for a day. Deterministic for (date, history), so it is the
 * same plan every time it is opened that day.
 *  - Always ends with a Deep Focus exercise (the app's core idea).
 *  - Includes the weakest / untrained skill, then rotates skills that were trained least recently.
 *  - Inside a skill, prefers the game played least recently, and avoids repeating yesterday's games,
 *    so improvement does not come from repeating one game.
 */
export function generatePlan(input: {
  date: string;
  slotCount: number;
  scores: Record<Skill, SkillScore>;
  results: readonly ResultRecord[];
  available: readonly GameId[];
  previousPlan?: DailyPlan | null;
}): DailyPlan {
  const { date, scores, results, available, previousPlan } = input;
  const slotCount = Math.min(6, Math.max(3, input.slotCount));
  const rng = createRng(hashSeed(`plan:${date}`));
  const skillDay = lastSkillDay(results);
  const gameDay = lastPlayedMap(results);
  const yesterday = addDays(date, -1);
  const avoid = new Set<GameId>(previousPlan && previousPlan.date === yesterday ? previousPlan.slots.map((s) => s.gameId) : []);

  // 1) Choose skills.
  const coreCount = slotCount - 1;
  const ranked = rng
    .shuffle(CORE_SKILLS)
    .sort((a, b) => {
      // Untrained skills first, then lowest score, then least recently trained.
      const sa = scores[a].score;
      const sb = scores[b].score;
      if ((sa === null) !== (sb === null)) return sa === null ? -1 : 1;
      return (sa ?? 0) - (sb ?? 0);
    });
  const weakest = ranked[0];
  const byStaleness = rng.shuffle(CORE_SKILLS.filter((s) => s !== weakest)).sort((a, b) => {
    const da = skillDay.get(a);
    const db = skillDay.get(b);
    if (!da || !db) return da ? 1 : db ? -1 : 0;
    return diffDays(db, da); // older first
  });
  const skills: Skill[] = [weakest, ...byStaleness];
  while (skills.length < coreCount) skills.push(ranked[(skills.length - CORE_SKILLS.length) % ranked.length]);
  const chosen = skills.slice(0, coreCount);
  // Interleave so similar demands are not back-to-back; deep focus last.
  const order: Skill[] = [...CORE_SKILLS, ...CORE_SKILLS].filter((s) => chosen.includes(s));
  const ordered: Skill[] = [];
  const remaining = [...chosen];
  for (const s of order) {
    const i = remaining.indexOf(s);
    if (i >= 0) {
      ordered.push(s);
      remaining.splice(i, 1);
    }
  }
  ordered.push('deep');

  // 2) Choose a game for each skill.
  const used = new Set<GameId>();
  const slots: PlanSlot[] = ordered.map((skill) => {
    const pool = available.filter((g) => CATALOG[g].skill === skill && !used.has(g));
    const candidates = pool.filter((g) => !avoid.has(g));
    const list = candidates.length ? candidates : pool;
    if (list.length === 0) throw new Error(`No available game for skill ${skill}`);
    const sorted = rng.shuffle(list).sort((a, b) => {
      const da = gameDay.get(a);
      const db = gameDay.get(b);
      if (!da || !db) return da ? 1 : db ? -1 : 0; // never played first
      return diffDays(db, da);
    });
    used.add(sorted[0]);
    return { skill, gameId: sorted[0] };
  });
  return { date, slots };
}

export interface PlanProgress {
  done: boolean[];
  completed: number;
  total: number;
  /** Index of the next unfinished exercise, or null when the plan is complete. */
  next: number | null;
  minutes: number;
}

export function planProgress(plan: DailyPlan, results: readonly ResultRecord[]): PlanProgress {
  const done = plan.slots.map(() => false);
  let ms = 0;
  for (const r of results) {
    if (r.planDate === plan.date && r.planSlot !== null && r.planSlot < done.length) {
      done[r.planSlot] = true;
      ms += r.durationMs;
    }
  }
  const completed = done.filter(Boolean).length;
  const next = done.indexOf(false);
  return { done, completed, total: done.length, next: next === -1 ? null : next, minutes: ms / 60000 };
}

/** Other games that can replace a slot (same skill, not already in the plan). */
export function swapOptions(plan: DailyPlan, index: number, available: readonly GameId[]): GameId[] {
  const slot = plan.slots[index];
  const inPlan = new Set(plan.slots.map((s) => s.gameId));
  return available.filter((g) => CATALOG[g].skill === slot.skill && !inPlan.has(g));
}

export function swapSlot(plan: DailyPlan, index: number, gameId: GameId): DailyPlan {
  return {
    ...plan,
    slots: plan.slots.map((s, i) => (i === index ? { skill: CATALOG[gameId].skill, gameId } : s)),
  };
}

/** Days on which the stored results show a completed daily plan. */
export function completedPlanDays(results: readonly ResultRecord[]): Set<string> {
  const slots = new Map<string, { size: number; seen: Set<number> }>();
  for (const r of results) {
    if (!r.planDate || r.planSlot === null || !r.planSize) continue;
    const entry = slots.get(r.planDate) ?? { size: r.planSize, seen: new Set<number>() };
    entry.seen.add(r.planSlot);
    slots.set(r.planDate, entry);
  }
  const out = new Set<string>();
  for (const [day, e] of slots) if (e.seen.size >= e.size) out.add(day);
  return out;
}
