import { CATALOG } from '@/core/catalog';
import { clamp } from '@/core/scoring';
import type { GameId } from '@/core/types';

/**
 * The speed part of a result on 0..1, for display next to accuracy. It mirrors the formula in
 * core/scoring `evaluate` (a test keeps them equal); it is never stored and changes no score.
 * Null for games where speed does not count.
 */
export function speedShare(gameId: GameId, meanRtMs: number | null, timeScale: number): number | null {
  const meta = CATALOG[gameId];
  if (meta.speedWeight <= 0 || !meta.rtRangeMs || meanRtMs === null) return null;
  const [fast, slow] = meta.rtRangeMs.map((v) => v * timeScale);
  return clamp((slow - meanRtMs) / (slow - fast));
}
