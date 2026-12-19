import { CATALOG } from '@/core/catalog';
import { parseLocalDate } from '@/core/dates';
import type { GameId, ResultRecord } from '@/core/types';

let n = 0;

/** Builds a realistic stored result for tests. */
export function makeResult(p: Partial<ResultRecord> & { gameId?: GameId; localDate?: string } = {}): ResultRecord {
  const gameId = p.gameId ?? 'color-focus';
  const localDate = p.localDate ?? '2026-12-01';
  const playedAt = p.playedAt ?? parseLocalDate(localDate).getTime() + (n % 1000) * 1000;
  n++;
  return {
    id: p.id ?? `r${n}`,
    gameId,
    skill: CATALOG[gameId].skill,
    context: 'free',
    level: 3,
    correct: 8,
    total: 10,
    attempts: null,
    accuracy: 0.8,
    performance: 0.8,
    score: 112,
    xp: 26,
    durationMs: 90_000,
    meanRtMs: null,
    planDate: null,
    planSlot: null,
    planSize: null,
    ...p,
    playedAt,
    localDate,
  };
}
