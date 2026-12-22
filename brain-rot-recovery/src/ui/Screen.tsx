import { useCallback, useRef, useState, type ReactNode, type Ref } from 'react';
import { ScrollView, StyleSheet, View, type NativeScrollEvent, type ScrollViewInstance, type NativeSyntheticEvent, type StyleProp, type ViewStyle } from 'react-native';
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
  /** For screens that open at a section (scrollTo). */
  scrollRef?: Ref<ScrollViewInstance>;
}

/** Page container: safe areas, background, optional scroll, sticky header/footer. */
export function Screen({ children, scroll = true, header, footer, edges = ['top', 'bottom'], contentStyle, bg, testID, scrollRef }: Props) {
  const { c, space } = useTheme();
  const padding = { padding: space.lg, gap: space.lg };
  // The footer fade only shows while content really continues below the visible area (not over a card that
  // already fits, and not once the end is reached). Until the sizes are known it shows, as before.
  const size = useRef({ view: 0, content: 0, offset: 0 });
  const [more, setMore] = useState(true);
  const update = useCallback(() => {
    const { view, content, offset } = size.current;
    if (view === 0 || content === 0) return;
    const next = content - space.xxxl > offset + view + 1;
    setMore((m) => (m === next ? m : next));
  }, [space.xxxl]);
  return (
    <SafeAreaView edges={edges} style={[styles.flex, { backgroundColor: bg ?? c.bg }]} testID={testID}>
      {header ? <View style={styles.column}>{header}</View> : null}
      <View style={styles.column}>
        <SaveNotice />
      </View>
      {scroll ? (
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={[styles.column, padding, { paddingBottom: space.xxxl }, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onLayout={(e) => {
            size.current.view = e.nativeEvent.layout.height;
            update();
          }}
          onContentSizeChange={(_w, h) => {
            size.current.content = h;
            update();
          }}
          onScroll={
            footer
              ? (e: NativeSyntheticEvent<NativeScrollEvent>) => {
                  size.current.offset = e.nativeEvent.contentOffset.y;
                  update();
                }
              : undefined
          }
          scrollEventThrottle={32}
          testID={testID ? `${testID}-scroll` : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, styles.column, padding, contentStyle]}>{children}</View>
      )}
      {footer ? (
        <View style={[styles.column, { padding: space.lg, paddingTop: space.sm }]}>
          {scroll && more ? <ScrollFade color={bg ?? c.bg} /> : null}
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
