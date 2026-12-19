import type { ComponentType } from 'react';

import type { GameId, GameOutcome } from '@/core/types';
import type { IconName } from '@/ui/Icon';

export interface PlayArea {
  width: number;
  height: number;
}

/** Props every game component receives from the GameShell. */
export interface GameProps {
  /** Difficulty 1..10 chosen by the adaptive engine. */
  level: number;
  /** Seed for all random content of this play-through. */
  seed: number;
  /** Multiplier for time limits / display times (kids & seniors get more time). */
  timeScale: number;
  /** Shorter variant used by the initial assessment. */
  short: boolean;
  /** True while the app is backgrounded or the player pressed pause: stop timers. */
  paused: boolean;
  reduceMotion: boolean;
  /** Measured size of the play area (dp). */
  area: PlayArea;
  /** Report a finished play-through exactly once. */
  onFinish: (outcome: GameOutcome) => void;
  /** Optional progress shown in the shell header (e.g. 3 / 10). */
  onProgress?: (done: number, total: number) => void;
}

/** Minimum strings every game provides, in both languages. */
export interface BaseGameStrings {
  name: string;
  /** Short line shown in lists. */
  tagline: string;
  /** One sentence: what to do. Understandable in a few seconds. */
  rule: string;
}

export interface GameModule<S extends BaseGameStrings = BaseGameStrings> {
  id: GameId;
  icon: IconName;
  strings: { en: S; ar: S };
  Component: ComponentType<GameProps>;
  /** Show a 3-2-1 countdown before play (games where reaction time matters). */
  countdown?: boolean;
  /** Small static illustration for the "how to play" card. */
  Example?: ComponentType;
}
