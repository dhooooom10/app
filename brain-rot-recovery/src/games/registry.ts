import { CATALOG } from '@/core/catalog';
import type { GameId, Skill } from '@/core/types';

import { colorFocus } from './color-focus';
import type { BaseGameStrings, GameModule } from './types';

/**
 * Every playable game. A game appears in the app only once it is registered here
 * with a working component, engine and strings in both languages.
 */
const MODULES: Partial<Record<GameId, GameModule<BaseGameStrings>>> = {
  'color-focus': colorFocus as unknown as GameModule<BaseGameStrings>,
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
