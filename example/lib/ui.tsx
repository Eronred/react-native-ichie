import { Link } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import type { Href } from 'expo-router';
import * as React from 'react';
import { I18nManager, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// The floating tab bar, above the home indicator.
const TAB_BAR_HEIGHT = 60;
const ANDROID_HEADER_HEIGHT = 56;

export interface ExampleLink {
  href: Href;
  title: string;
  note: string;
}

/** The list a tab opens with: one row per example, under the native large title. */
export function ExampleList({ items }: { items: readonly ExampleLink[] }) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.list}
      contentContainerStyle={styles.listContent}>
      <View style={styles.group}>
        {items.map((item, i) => (
          <Link key={item.title} href={item.href} asChild>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.title}
              style={styles.row}>
              <View style={[styles.rowBody, i > 0 && styles.rowDivider]}>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>{item.title}</Text>
                  <Text style={styles.rowNote}>{item.note}</Text>
                </View>
                <Text style={styles.chevron}>{I18nManager.isRTL ? '‹' : '›'}</Text>
              </View>
            </Pressable>
          </Link>
        ))}
      </View>
    </ScrollView>
  );
}

interface ScreenProps {
  /** The page draws under the floating tab bar itself (a sheet, a scrolling list). */
  extendsUnderTabBar?: boolean;
  /** The page set `headerTransparent`, so its header floats over it on Android too. */
  transparentHeader?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Root of a page that does not scroll as a whole. On iOS the native header and tab bar
 * float over the content, so the page is laid out between them; on Android it already is.
 */
export function Screen({
  style,
  children,
  extendsUnderTabBar = false,
  transparentHeader = false,
}: ScreenProps) {
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const padding =
    Platform.OS === 'ios'
      ? {
          paddingTop: headerHeight + 8,
          paddingBottom: extendsUnderTabBar ? 0 : insets.bottom + TAB_BAR_HEIGHT,
        }
      : // Android lays the page out below an opaque header, and under a transparent one.
        transparentHeader && {
          paddingTop: Math.max(headerHeight, insets.top + ANDROID_HEADER_HEIGHT),
        };
  return <View style={[styles.screen, style, padding]}>{children}</View>;
}

/** A plain white page for a component demo: content pinned to the top. */
export function Page({ children }: { children: React.ReactNode }) {
  return <Screen style={styles.page}>{children}</Screen>;
}

/** One line of state under a calendar, read by the UI tests. */
export function Status({ children, testID }: { children: React.ReactNode; testID?: string }) {
  return (
    <Text testID={testID} style={styles.status}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: '#f2f2f7' },
  listContent: { padding: 16 },
  group: { backgroundColor: '#ffffff', borderRadius: 14, overflow: 'hidden' },
  row: { paddingStart: 16 },
  rowBody: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingEnd: 16 },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#c6c6c8' },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 17, color: '#000000', textAlign: 'left' },
  rowNote: { fontSize: 13, color: '#8a8a8e', marginTop: 2, textAlign: 'left' },
  chevron: { fontSize: 22, color: '#c4c4c7' },
  screen: { flex: 1 },
  page: { backgroundColor: '#ffffff', paddingHorizontal: 16 },
  status: { fontSize: 13, color: '#8a8a8e', textAlign: 'center', marginBottom: 12 },
});
