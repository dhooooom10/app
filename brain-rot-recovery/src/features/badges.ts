import type { AchievementId } from '@/core/achievements';
import type { BadgeTier } from '@/theme/tokens';
import type { IconName } from '@/ui/Icon';

/**
 * Presentation-only grouping of the existing badges into tiers. Unlock rules are unchanged
 * (src/core/achievements.ts); this only decides how a badge looks and where it is listed.
 */
export const BADGE_TIER: Record<AchievementId, BadgeTier> = {
  'first-session': 'bronze',
  'games-10': 'bronze',
  'streak-3': 'bronze',
  'daily-plan': 'bronze',
  explorer: 'bronze',
  'deep-focus': 'bronze',
  'games-50': 'silver',
  'streak-7': 'silver',
  'accuracy-90': 'silver',
  'all-skills': 'silver',
  'level-5': 'silver',
  'focus-hour': 'silver',
  'games-100': 'gold',
  'streak-30': 'gold',
  'improved-baseline': 'gold',
};

export const TIERS: readonly BadgeTier[] = ['bronze', 'silver', 'gold'];

export const BADGE_ICON: Record<AchievementId, IconName> = {
  'first-session': 'sparkle',
  'games-10': 'star',
  'games-50': 'award',
  'games-100': 'crown',
  'streak-3': 'flame',
  'streak-7': 'flame',
  'streak-30': 'calendar',
  'accuracy-90': 'target',
  'deep-focus': 'mountain',
  'daily-plan': 'checkCircle',
  'all-skills': 'brain',
  explorer: 'mapPin',
  'level-5': 'gauge',
  'improved-baseline': 'trendUp',
  'focus-hour': 'timer',
};
