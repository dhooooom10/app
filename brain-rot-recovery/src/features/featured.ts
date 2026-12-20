import { CATALOG } from '@/core/catalog';
import type { ChallengeStatus, DailyKind } from '@/core/challenges';
import type { DailyPlan, PlanProgress } from '@/core/plan';
import { createRng, hashSeed } from '@/core/rng';
import type { GameId, ResultRecord, Skill } from '@/core/types';
import type { TrainingGoal } from '@/state/models';

export interface Featured {
  gameId: GameId;
  skill: Skill;
  /** Set when the featured game is a slot of today's plan (it then counts for the plan). */
  slot: number | null;
}

const GOAL_SKILL: Record<TrainingGoal, Skill> = { focus: 'focus', memory: 'memory', calm: 'deep' };

/**
 * Which game the home screen features as "today's challenge". Presentation only:
 * it picks a game that helps with the day's challenge (core/challenges), preferring
 * an unfinished slot of today's plan, then the person's goal. Same answer all day.
 */
export function featuredGame(
  day: string,
  challenge: ChallengeStatus<DailyKind>,
  plan: DailyPlan | undefined,
  progress: PlanProgress | null,
  results: readonly ResultRecord[],
  goal: TrainingGoal | null,
  available: readonly GameId[],
): Featured | null {
  if (available.length === 0) return null;
  const rng = createRng(hashSeed(`featured:${day}`));
  const openSlot = (want?: Skill) => {
    if (!plan || !progress) return null;
    const i = plan.slots.findIndex((s, k) => !progress.done[k] && (!want || s.skill === want) && available.includes(s.gameId));
    return i === -1 ? null : { gameId: plan.slots[i].gameId, skill: plan.slots[i].skill, slot: i };
  };
  const ofSkill = (skill: Skill) => available.filter((id) => CATALOG[id].skill === skill);
  const pick = (ids: readonly GameId[]): Featured | null => {
    if (ids.length === 0) return null;
    const id = rng.pick([...ids]);
    return { gameId: id, skill: CATALOG[id].skill, slot: null };
  };
  const goalSkill = goal ? GOAL_SKILL[goal] : null;

  switch (challenge.kind) {
    case 'accuracy-skill': {
      const skill = challenge.skill ?? goalSkill ?? 'focus';
      return openSlot(skill) ?? pick(ofSkill(skill)) ?? openSlot() ?? pick(available);
    }
    case 'deep-focus':
      return openSlot('deep') ?? pick(ofSkill('deep')) ?? pick(available);
    case 'try-new': {
      const played = new Set(results.map((r) => r.gameId));
      const fresh = available.filter((id) => !played.has(id));
      const preferred = goalSkill ? fresh.filter((id) => CATALOG[id].skill === goalSkill) : [];
      return pick(preferred) ?? pick(fresh) ?? openSlot() ?? pick(available);
    }
    default:
      return openSlot() ?? (goalSkill ? pick(ofSkill(goalSkill)) : null) ?? pick(available);
  }
}
