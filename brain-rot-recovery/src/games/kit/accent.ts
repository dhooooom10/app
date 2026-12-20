import { createContext, useContext } from 'react';

import type { Skill } from '@/core/types';
import { useTheme } from '@/theme';

/** The category of the game being played; GameShell provides it so shared controls take its colour. */
export const GameSkillContext = createContext<Skill | null>(null);

/** One accent per screen: inside a game it is the category colour, elsewhere the primary colour. */
export function useGameAccent(): { color: string; soft: string; skill: Skill | null } {
  const skill = useContext(GameSkillContext);
  const { c } = useTheme();
  return skill ? { color: c.skill[skill], soft: c.skillSoft[skill], skill } : { color: c.primary, soft: c.primarySoft, skill: null };
}
