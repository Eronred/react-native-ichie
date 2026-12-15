import * as React from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { useSharedDate } from './CalendarProvider';
import { DateString } from './core/date';
import { formatDate } from './core/locale';
import { useCalendarAppearance } from './theme';

export interface AgendaSection<T> {
  date: DateString;
  data: readonly T[];
}

export interface AgendaListProps<T> {
  /** One section per day, in date order. */
  sections: readonly AgendaSection<T>[];
  renderItem: (item: T, date: DateString) => React.ReactElement | null;
  keyExtractor?: (item: T, index: number) => string;
  /** Default: the date, written out in `locale`. */
  renderSectionHeader?: (date: DateString) => React.ReactElement | null;
  /** The day at the top; inside a `CalendarProvider` it can be left out. */
  date?: DateString;
  /** Scrolling brought another day to the top. */
  onDateChange?: (date: DateString) => void;
  locale?: string;
  /**
   * Height of every item, when they are all the same. With it the list can open at, and
   * jump to, any day at once; without it a far day is reached in a few steps.
   */
  itemHeight?: number;
  /** Height of a section header. Default 30, the height of the default header. */
  sectionHeaderHeight?: number;
  stickySectionHeadersEnabled?: boolean;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

const VIEWABILITY = { itemVisiblePercentThreshold: 10 };
const HEADER_HEIGHT = 30;

/**
 * Position of every row of a section list whose items share one height. A section list
 * counts a header and a footer around the items of each section.
 */
export function agendaLayout(
  counts: readonly number[],
  itemHeight: number,
  headerHeight: number
): { length: number; offset: number }[] {
  const rows: { length: number; offset: number }[] = [];
  let offset = 0;
  const push = (length: number) => {
    rows.push({ length, offset });
    offset += length;
  };
  for (const count of counts) {
    push(headerHeight);
    for (let i = 0; i < count; i++) push(itemHeight);
    push(0);
  }
  return rows;
}

/**
 * A list of days with their items that stays in step with a date: scroll it and the
 * date follows the day at the top; change the date and the list scrolls to that day.
 */
export function AgendaList<T>({
  sections,
  renderItem,
  keyExtractor,
  renderSectionHeader,
  date: ownDate,
  onDateChange,
  locale,
  itemHeight,
  sectionHeaderHeight = HEADER_HEIGHT,
  stickySectionHeadersEnabled = true,
  style,
  contentContainerStyle,
}: AgendaListProps<T>) {
  const [date, setDate] = useSharedDate(ownDate, onDateChange);
  const listRef = React.useRef<SectionList<T, AgendaSection<T>>>(null);
  // `top` is the day the list itself reported; `byUser` is true while a finger moved it.
  const state = React.useRef({
    top: undefined as DateString | undefined,
    byUser: false,
    retries: 0,
    setDate,
  });
  React.useLayoutEffect(() => {
    state.current.setDate = setDate;
  });

  // The date was changed elsewhere: bring its day (or the next one that has items) to the top.
  React.useEffect(() => {
    const s = state.current;
    if (date === undefined || date === s.top) return;
    const index = sections.findIndex((section) => section.date >= date);
    if (index === -1) return;
    // The first time is where the list opens: no animation.
    const animated = s.top !== undefined;
    s.top = date;
    s.byUser = false;
    s.retries = 0;
    listRef.current?.scrollToLocation({ sectionIndex: index, itemIndex: 0, animated });
  }, [date, sections]);

  const onViewableItemsChanged = React.useCallback(
    ({ viewableItems }: { viewableItems: readonly { section?: { date?: DateString } }[] }) => {
      const s = state.current;
      const top = viewableItems[0]?.section?.date;
      if (!s.byUser || top === undefined || top === s.top) return;
      s.top = top;
      s.setDate(top);
    },
    []
  );

  const { palette } = useCalendarAppearance();
  const rows = React.useMemo(
    () =>
      itemHeight === undefined
        ? null
        : agendaLayout(
            sections.map((section) => section.data.length),
            itemHeight,
            sectionHeaderHeight
          ),
    [sections, itemHeight, sectionHeaderHeight]
  );
  const getItemLayout = rows
    ? (_: unknown, index: number) => ({ ...(rows[index] ?? { length: 0, offset: 0 }), index })
    : undefined;

  return (
    <SectionList
      ref={listRef}
      style={style}
      contentContainerStyle={contentContainerStyle}
      sections={sections as AgendaSection<T>[]}
      keyExtractor={keyExtractor}
      renderItem={({ item, section }) => renderItem(item, section.date)}
      renderSectionHeader={({ section }) =>
        renderSectionHeader ? (
          renderSectionHeader(section.date)
        ) : (
          <View style={[styles.header, { backgroundColor: palette.surface }]}>
            <Text
              accessibilityRole="header"
              style={[styles.headerText, { color: palette.textMuted }]}>
              {formatDate(section.date, locale, { weekday: 'long', month: 'long', day: 'numeric' })}
            </Text>
          </View>
        )
      }
      stickySectionHeadersEnabled={stickySectionHeadersEnabled}
      onScrollBeginDrag={() => {
        state.current.byUser = true;
      }}
      getItemLayout={getItemLayout}
      // Without `itemHeight` a far row is not measured yet: go near it, then try again.
      onScrollToIndexFailed={({ index, averageItemLength }) => {
        const s = state.current;
        listRef.current
          ?.getScrollResponder()
          ?.scrollTo({ y: index * averageItemLength, animated: false });
        const sectionIndex = sections.findIndex((section) => section.date >= (s.top ?? ''));
        if (sectionIndex === -1 || s.retries++ >= 5) return;
        setTimeout(() => {
          listRef.current?.scrollToLocation({ sectionIndex, itemIndex: 0, animated: false });
        }, 50);
      }}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={VIEWABILITY}
    />
  );
}

const styles = StyleSheet.create({
  header: {
    height: HEADER_HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  headerText: { fontSize: 13, fontWeight: '600', textAlign: 'left' },
});
