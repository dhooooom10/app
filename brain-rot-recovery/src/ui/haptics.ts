import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { useApp } from '@/state/store';

const enabled = () => Platform.OS !== 'web' && useApp.getState().settings.haptics;

/** Light, optional haptic feedback. Failures are ignored (e.g. devices without a motor). */
export const haptic = {
  tap: () => {
    if (enabled()) Haptics.selectionAsync().catch(() => {});
  },
  success: () => {
    if (enabled()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  error: () => {
    if (enabled()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  },
};
