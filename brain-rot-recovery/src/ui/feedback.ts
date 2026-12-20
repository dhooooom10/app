import type { Skill } from '@/core/types';

import { haptic } from './haptics';
import { categorySound, playSound } from './sound';

/**
 * One call per game event: the matching haptic and sound together, each honouring
 * its own setting. Games use this instead of calling haptics or audio directly.
 */
export const cue = {
  tap: () => haptic.tap(),
  correct: () => {
    haptic.success();
    playSound('correct');
  },
  wrong: () => {
    haptic.error();
    playSound('wrong');
  },
  complete: () => playSound('complete'),
  achievement: () => {
    haptic.achievement();
    playSound('achievement');
  },
  category: (skill: Skill) => playSound(categorySound(skill)),
};
