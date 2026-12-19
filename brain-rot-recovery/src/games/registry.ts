import { CATALOG } from '@/core/catalog';
import type { GameId, Skill } from '@/core/types';

import { colorFocus } from './color-focus';
import { distraction } from './distraction';
import { focusTimer } from './focus-timer';
import { memoryCards } from './memory-cards';
import { mentalMath } from './mental-math';
import { movingTarget } from './moving-target';
import { numberCompare } from './number-compare';
import { numberMemory } from './number-memory';
import { oddOne } from './odd-one';
import { quickDecisions } from './quick-decisions';
import { reaction } from './reaction';
import { selectiveAttention } from './selective-attention';
import { sequenceMemory } from './sequence-memory';
import { shapeSort } from './shape-sort';
import { spatialMemory } from './spatial-memory';
import { spotDifference } from './spot-difference';
import { symbolMatch } from './symbol-match';
import type { BaseGameStrings, GameModule } from './types';
import { visualMemory } from './visual-memory';
import { wordRecall } from './word-recall';

// Each module keeps its own string type; the registry only needs the shared base.
const reg = <S extends BaseGameStrings>(m: GameModule<S>) => m as unknown as GameModule<BaseGameStrings>;

/**
 * Every playable game. A game appears in the app only once it is registered here
 * with a working component, engine and strings in both languages.
 */
const MODULES: Partial<Record<GameId, GameModule<BaseGameStrings>>> = {
  // Focus & attention
  'color-focus': reg(colorFocus),
  'odd-one': reg(oddOne),
  'selective-attention': reg(selectiveAttention),
  'spot-difference': reg(spotDifference),
  'moving-target': reg(movingTarget),
  distraction: reg(distraction),
  // Memory
  'memory-cards': reg(memoryCards),
  'number-memory': reg(numberMemory),
  'spatial-memory': reg(spatialMemory),
  'sequence-memory': reg(sequenceMemory),
  'visual-memory': reg(visualMemory),
  'word-recall': reg(wordRecall),
  // Logic
  'mental-math': reg(mentalMath),
  // Processing speed
  reaction: reg(reaction),
  'number-compare': reg(numberCompare),
  'shape-sort': reg(shapeSort),
  'symbol-match': reg(symbolMatch),
  'quick-decisions': reg(quickDecisions),
  // Deep focus
  'focus-timer': reg(focusTimer),
};

export function getGame(id: GameId): GameModule<BaseGameStrings> {
  const m = MODULES[id];
  if (!m) throw new Error(`Game not registered: ${id}`);
  return m;
}

export function isRegistered(id: string): id is GameId {
  return id in MODULES;
}

export function registeredGames(): GameModule<BaseGameStrings>[] {
  return Object.values(MODULES) as GameModule<BaseGameStrings>[];
}

export function registeredForSkill(skill: Skill): GameModule<BaseGameStrings>[] {
  return registeredGames().filter((g) => CATALOG[g.id].skill === skill);
}
