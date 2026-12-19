import { useEffect, useRef, useState } from 'react';

import type { GameOutcome } from '@/core/types';

import type { ChoiceState } from './ChoiceButton';
import { useGameClock, useOnce } from './useGameClock';

/** How long the right/wrong reveal stays on screen before the next item. */
export const REVEAL_MS = { correct: 700, wrong: 900 } as const;

interface Options {
  total: number;
  paused: boolean;
  onFinish: (outcome: GameOutcome) => void;
  onProgress?: (done: number, total: number) => void;
  /** Record the thinking time of correctly answered items (games where speed counts a little). */
  timed: boolean;
}

/**
 * Shared flow for untimed multiple-choice items (used by the logic games):
 * one item at a time, one answer per item, a short reveal of the right answer,
 * then the next item. All timers go through the pausable game clock.
 */
export function useChoiceRounds({ total, paused, onFinish, onProgress, timed }: Options) {
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const locked = useRef(false);
  const shownAt = useRef(0);
  const stats = useRef({ correct: 0, rts: [] as number[] });

  useEffect(() => {
    onProgress?.(index, total);
    shownAt.current = clock.elapsed();
    locked.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  /** Answer the current item with option `choice`; `correctIndex` is the right option. */
  const choose = (choice: number, correctIndex: number) => {
    if (locked.current) return;
    locked.current = true;
    const ok = choice === correctIndex;
    if (ok) {
      stats.current.correct++;
      stats.current.rts.push(Math.round(clock.elapsed() - shownAt.current));
    }
    setPicked(choice);
    const current = index;
    clock.after(ok ? REVEAL_MS.correct : REVEAL_MS.wrong, () => {
      const next = current + 1;
      if (next >= total) {
        onProgress?.(total, total);
        finish({
          correct: stats.current.correct,
          total,
          durationMs: Math.round(clock.elapsed()),
          ...(timed ? { reactionTimesMs: stats.current.rts } : {}),
        });
        return;
      }
      setPicked(null);
      setIndex(next);
    });
  };

  /** Visual state of option `i` (the right answer is always revealed after a choice). */
  const stateOf = (i: number, correctIndex: number): ChoiceState => {
    if (picked === null) return 'idle';
    if (i === correctIndex) return 'correct';
    if (i === picked) return 'wrong';
    return 'dim';
  };

  return { index, picked, answered: picked !== null, choose, stateOf };
}
