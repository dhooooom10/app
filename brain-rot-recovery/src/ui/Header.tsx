import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useT } from '@/i18n';
import { HIT, useLabelLines, useTheme } from '@/theme';
import { CONTENT_MAX_WIDTH } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

interface Props {
  title?: string;
  onBack?: () => void;
  backIcon?: IconName;
  backLabel?: string;
  right?: ReactNode;
  showBack?: boolean;
}

export function Header({ title, onBack, backIcon = 'arrowLeft', backLabel, right, showBack = true }: Props) {
  const { space } = useTheme();
  const { t } = useT();
  // Long titles take a second line from the app's Large size instead of being cut off ("Daily traini…").
  const titleLines = useLabelLines();
  // The title's own width, between the two buttons: a word wider than that shrinks the title instead of splitting.
  const { width } = useWindowDimensions();
  const titleColumn = Math.min(width, CONTENT_MAX_WIDTH) - 2 * space.sm - 2 * HIT;
  const goBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <View style={[styles.row, { paddingHorizontal: space.sm, minHeight: 56 }]}>
      {showBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel ?? t('common.back')}
          onPress={goBack}
          hitSlop={8}
          style={styles.btn}
          testID="header-back"
        >
          <Icon name={backIcon} />
        </Pressable>
      ) : (
        <View style={styles.btn} />
      )}
      <View style={styles.title}>
        {title ? (
          <Text variant="heading" numberOfLines={titleLines} center accessibilityRole="header" column={titleColumn} testID="header-title">
            {title}
          </Text>
        ) : null}
      </View>
      <View style={[styles.btn, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  btn: { width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center' },
  right: { alignItems: 'center' },
  title: { flex: 1, alignItems: 'center' },
});
