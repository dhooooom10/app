import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { useApp } from '@/state/store';

const enabled = () => Platform.OS !== 'web' && useApp.getState().settings.haptics;
const run = (p: () => Promise<void>) => {
  if (enabled()) p().catch(() => {});
};

/**
 * Haptic map. Optional (Settings > Vibration) and ignored on devices without a motor.
 * - tap: selection tick for choices and toggles.
 * - success: a light tap for a correct answer.
 * - error: a soft, rounded tap for a miss. Deliberately not the triple "error" buzz:
 *   a mistake is information, not a punishment.
 * - achievement: the strongest cue, kept for badges and personal bests.
 */
export const haptic = {
  tap: () => run(() => Haptics.selectionAsync()),
  success: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  error: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)),
  achievement: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
