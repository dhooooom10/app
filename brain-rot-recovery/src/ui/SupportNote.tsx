import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';

import { Icon } from './Icon';
import { Text } from './Text';

/**
 * One calm line pointing to a professional or a trusted person. Shown when text a
 * person typed suggests distress (core/safety). Never a diagnosis, never alarming:
 * no red, no sound, no vibration; announced politely to screen readers.
 */
export function SupportNote() {
  const { t } = useT();
  const { c, space, radius } = useTheme();
  return (
    <View
      accessibilityLiveRegion="polite"
      accessible
      testID="support-note"
      style={{ flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: c.surfaceAlt, alignItems: 'flex-start' }}
    >
      <Icon name="heart" size={18} color={c.textMuted} />
      <Text variant="caption" style={{ flex: 1 }}>
        {t('common.supportNote')}
      </Text>
    </View>
  );
}
