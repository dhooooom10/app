import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';
import { CONTENT_MAX_WIDTH } from '@/theme/tokens';

import { SaveNotice } from './SaveNotice';
import { ScrollFade } from './ScrollFade';

interface Props {
  children: ReactNode;
  scroll?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
  /** Background override, e.g. the cooler Digital Wellness surface. */
  bg?: string;
}

/** Page container: safe areas, background, optional scroll, sticky header/footer. */
export function Screen({ children, scroll = true, header, footer, edges = ['top', 'bottom'], contentStyle, bg, testID }: Props) {
  const { c, space } = useTheme();
  const padding = { padding: space.lg, gap: space.lg };
  return (
    <SafeAreaView edges={edges} style={[styles.flex, { backgroundColor: bg ?? c.bg }]} testID={testID}>
      {header ? <View style={styles.column}>{header}</View> : null}
      <View style={styles.column}>
        <SaveNotice />
      </View>
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.column, padding, { paddingBottom: space.xxxl }, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, styles.column, padding, contentStyle]}>{children}</View>
      )}
      {footer ? (
        <View style={[styles.column, { padding: space.lg, paddingTop: space.sm }]}>
          {scroll ? <ScrollFade color={bg ?? c.bg} /> : null}
          {footer}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  column: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
});
