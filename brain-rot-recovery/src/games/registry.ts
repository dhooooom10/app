import { CATALOG } from '@/core/catalog';
import type { GameId, Skill } from '@/core/types';

import { colorFocus } from './color-focus';
import { criticalThinking } from './critical-thinking';
import { distraction } from './distraction';
import { focusTimer } from './focus-timer';
import { memoryCards } from './memory-cards';
import { logicPuzzles } from './logic-puzzles';
import { mentalMath } from './mental-math';
import { mentalPatience } from './mental-patience';
import { missingPiece } from './missing-piece';
import { movingTarget } from './moving-target';
import { noRush } from './no-rush';
import { numberCompare } from './number-compare';
import { numberMemory } from './number-memory';
import { numberSequence } from './number-sequence';
import { oddOne } from './odd-one';
import { patternRecognition } from './pattern-recognition';
import { quickDecisions } from './quick-decisions';
import { reaction } from './reaction';
import { readRemember } from './read-remember';
import { selectiveAttention } from './selective-attention';
import { sequenceMemory } from './sequence-memory';
import { shapeSort } from './shape-sort';
import { spatialMemory } from './spatial-memory';
import { spotDifference } from './spot-difference';
import { sustainedAttention } from './sustained-attention';
import { symbolMatch } from './symbol-match';
import type { BaseGameStrings, GameModule } from './types';
import { visualMemory } from './visual-memory';
import { wordRecall } from './word-recall';

// Each module keeps its own string type; the registry only needs the shared base.
const reg = <S extends BaseGameStrings>(m: GameModule<S>) => m as unknown as GameModule<BaseGameStrings>;

/**
 * Every game in the catalogue, each with a working component, engine and strings
 * in both languages. Typed as a full Record so a missing game fails typecheck.
 */
const MODULES: Record<GameId, GameModule<BaseGameStrings>> = {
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
  'number-sequence': reg(numberSequence),
  'mental-math': reg(mentalMath),
  'pattern-recognition': reg(patternRecognition),
  'logic-puzzles': reg(logicPuzzles),
  'missing-piece': reg(missingPiece),
  'critical-thinking': reg(criticalThinking),
  // Processing speed
  reaction: reg(reaction),
  'number-compare': reg(numberCompare),
  'shape-sort': reg(shapeSort),
  'symbol-match': reg(symbolMatch),
  'quick-decisions': reg(quickDecisions),
  // Deep focus
  'focus-timer': reg(focusTimer),
  'sustained-attention': reg(sustainedAttention),
  'read-remember': reg(readRemember),
  'mental-patience': reg(mentalPatience),
  'no-rush': reg(noRush),
};

export function getGame(id: GameId): GameModule<BaseGameStrings> {
  return MODULES[id];
}

export function isRegistered(id: string): id is GameId {
  return Object.prototype.hasOwnProperty.call(MODULES, id);
}

export function registeredGames(): GameModule<BaseGameStrings>[] {
  return Object.values(MODULES);
}

export function registeredForSkill(skill: Skill): GameModule<BaseGameStrings>[] {
  return registeredGames().filter((g) => CATALOG[g.id].skill === skill);
}
