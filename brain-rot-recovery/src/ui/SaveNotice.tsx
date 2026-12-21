import { View } from 'react-native';

import { useT } from '@/i18n';
import { retryPendingWrites, useApp } from '@/state/store';
import { useTheme } from '@/theme';

import { Button } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';

/**
 * Shown at the top of every screen while a save to the device has failed (for example, the
 * phone's storage is full). The app keeps working from memory; "Try again" retries the saves,
 * and the app also retries by itself when it comes back to the foreground.
 */
export function SaveNotice() {
  const failed = useApp((s) => s.saveFailed);
  const { t } = useT();
  const { c, space, radius } = useTheme();
  if (!failed) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      testID="save-notice"
      style={{ marginHorizontal: space.lg, marginBottom: space.sm, padding: space.md, gap: space.sm, borderRadius: radius.md, backgroundColor: c.surfaceAlt }}
    >
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
        <View style={{ paddingTop: 2 }}>
          <Icon name="info" size={18} color={c.textMuted} />
        </View>
        <Text variant="caption" style={{ flex: 1 }}>
          {t('common.saveFailed')}
        </Text>
      </View>
      <Button label={t('common.retry')} variant="secondary" size="md" onPress={() => retryPendingWrites()} testID="save-retry" />
    </View>
  );
}
