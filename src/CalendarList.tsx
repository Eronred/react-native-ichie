import * as React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import {
  CalendarGrid,
  CalendarGridProps,
  WeekdayRow,
  gridHeightFor,
  gridWidthFor,
  useWeekdays,
} from './CalendarGrid';
import { MonthString, addMonths, diffMonths, monthOf } from './core/date';
import { monthRowCount } from './core/grid';
import { formatMonth } from './core/locale';
import { EMPTY_SELECTION, useControllableState, useWidth } from './state';
import { useCalendarAppearance } from './theme';
import { useToday } from './today';
import type { CalendarListProps, CalendarListRef } from './types';

const VIEWABILITY = { itemVisiblePercentThreshold: 50 };

export interface MonthListLayout {
  months: MonthString[];
  /** Length of each item along the list: header + grid + spacing, or the page width. */
  lengths: number[];
  /** Offset of each item from the start of the list. */
  offsets: number[];
}

/**
 * Positions of every month in the list, so the list can jump anywhere without
 * rendering what is in between. Pure; `width` is the width of the grid.
 */
export function buildMonthListLayout(input: {
  firstMonth: MonthString;
  count: number;
  width: number;
  firstDay: number;
  fixedWeeks: boolean;
  cellHeight: number | 'square';
  gap: number;
  monthHeaderHeight: number;
  monthSpacing: number;
  /** Side by side: every month is one page as wide as the list. */
  pageWidth?: number;
}): MonthListLayout {
  const months: MonthString[] = new Array(input.count);
  const lengths: number[] = new Array(input.count);
  const offsets: number[] = new Array(input.count);
  // A month has 4, 5 or 6 rows: three possible heights, computed once.
  const heights = [4, 5, 6].map(
    (rows) =>
      input.monthHeaderHeight +
      gridHeightFor(rows, input.width, input.cellHeight, input.gap) +
      input.monthSpacing
  );
  let offset = 0;
  for (let i = 0; i < input.count; i++) {
    const month = addMonths(input.firstMonth, i);
    const rows = monthRowCount(month, { firstDay: input.firstDay, fixedWeeks: input.fixedWeeks });
    months[i] = month;
    lengths[i] = input.pageWidth ?? heights[rows - 4];
    offsets[i] = offset;
    offset += lengths[i];
  }
  return { months, lengths, offsets };
}

type MonthItemProps = Omit<CalendarGridProps, 'mode' | 'date' | 'style'> & {
  month: MonthString;
  height: number | undefined;
  pageWidth: number | undefined;
  monthHeaderHeight: number;
  renderMonthHeader: CalendarListProps['renderMonthHeader'];
};

// Props are compared shallowly: scrolling re-renders nothing, and a selection change
// re-renders each mounted month once (one native redraw per month).
const MonthItem = React.memo(function MonthItem({
  height,
  pageWidth,
  monthHeaderHeight,
  renderMonthHeader,
  ...calendarProps
}: MonthItemProps) {
  const { month, locale } = calendarProps;
  const { palette } = useCalendarAppearance();
  return (
    <View style={{ height, width: pageWidth }}>
      {monthHeaderHeight > 0 && (
        <View style={[styles.header, { height: monthHeaderHeight }]}>
          {renderMonthHeader ? (
            renderMonthHeader(month)
          ) : (
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              style={[styles.headerText, { color: palette.text }]}>
              {formatMonth(month, locale)}
            </Text>
          )}
        </View>
      )}
      <CalendarGrid {...calendarProps} showWeekdays={false} />
    </View>
  );
});

/**
 * Scrolling list of months, top to bottom or side by side (`horizontal`). Only the months near the viewport are mounted
 * (each one is a single native view), and every month's position is known up front,
 * so the list can open at, and jump to, any month instantly.
 */
export const CalendarList = React.forwardRef<CalendarListRef, CalendarListProps>(
  function CalendarList(props, ref) {
    const {
      initialMonth,
      pastMonths = 600,
      futureMonths = 600,
      monthHeaderHeight = 44,
      renderMonthHeader,
      monthSpacing = 16,
      horizontal = false,
      pagingEnabled = false,
      onVisibleMonthChange,
      style,
      contentContainerStyle,
      // Handled once by the list instead of by every month:
      showWeekdays = true,
      weekdayFormat = 'short',
      weekdayStyle,
      renderWeekday,
      selection: controlledSelection,
      defaultSelection,
      onSelectionChange,
      today: todayProp,
      ...shared
    } = props;
    const { firstDay = 1, fixedWeeks = false, cellHeight = 'square', gap = 0, locale } = shared;

    // Read here, so every month agrees on "today". It moves at midnight; the month the
    // list is laid out around does not, so nothing shifts.
    const today = useToday(todayProp);
    const [anchor] = React.useState(() => initialMonth ?? monthOf(today));
    const firstMonth = React.useMemo(() => addMonths(anchor, -pastMonths), [anchor, pastMonths]);
    const count = pastMonths + futureMonths + 1;

    const [selection, handleSelectionChange] = useControllableState(
      controlledSelection,
      defaultSelection ?? EMPTY_SELECTION,
      onSelectionChange
    );
    const latest = React.useRef({ onVisibleMonthChange });
    React.useLayoutEffect(() => {
      latest.current = { onVisibleMonthChange };
    });

    const [width, onLayout] = useWidth(undefined);
    const gridWidth = gridWidthFor(width, shared.showWeekNumbers);

    const layout = React.useMemo(
      () =>
        buildMonthListLayout({
          firstMonth,
          count,
          width: gridWidth,
          firstDay,
          fixedWeeks,
          cellHeight,
          gap,
          monthHeaderHeight,
          monthSpacing,
          pageWidth: horizontal ? width : undefined,
        }),
      [
        firstMonth,
        count,
        gridWidth,
        width,
        horizontal,
        firstDay,
        fixedWeeks,
        cellHeight,
        gap,
        monthHeaderHeight,
        monthSpacing,
      ]
    );

    const listRef = React.useRef<FlatList<MonthString>>(null);
    React.useImperativeHandle(
      ref,
      () => ({
        scrollToMonth(month, animated = true) {
          const index = Math.max(0, Math.min(count - 1, diffMonths(month, firstMonth)));
          listRef.current?.scrollToIndex({ index, animated });
        },
      }),
      [count, firstMonth]
    );

    const getItemLayout = React.useCallback(
      (_: unknown, index: number) => ({
        length: layout.lengths[index],
        offset: layout.offsets[index],
        index,
      }),
      [layout]
    );

    const visibleMonth = React.useRef<MonthString | null>(null);
    const onViewableItemsChanged = React.useCallback(
      ({ viewableItems }: { viewableItems: readonly { item: unknown }[] }) => {
        const first = viewableItems[0]?.item as MonthString | undefined;
        if (first !== undefined && first !== visibleMonth.current) {
          visibleMonth.current = first;
          latest.current.onVisibleMonthChange?.(first);
        }
      },
      []
    );

    const weekdays = useWeekdays(firstDay, weekdayFormat, locale);

    // Not memoised on purpose: `MonthItem` compares its props, so only months whose
    // props actually changed re-render.
    const renderItem = ({ item, index }: { item: MonthString; index: number }) => (
      <MonthItem
        {...shared}
        month={item}
        today={today}
        width={width}
        height={horizontal ? undefined : layout.lengths[index]}
        pageWidth={horizontal ? width : undefined}
        monthHeaderHeight={monthHeaderHeight}
        renderMonthHeader={renderMonthHeader}
        selection={selection}
        onSelectionChange={handleSelectionChange}
      />
    );

    return (
      <View style={[styles.container, style]}>
        <View onLayout={onLayout}>
          {showWeekdays && (
            <WeekdayRow
              days={weekdays}
              gap={gap}
              weekdayStyle={weekdayStyle}
              renderWeekday={renderWeekday}
              showWeekNumbers={shared.showWeekNumbers}
            />
          )}
        </View>
        {width > 0 && (
          <FlatList
            ref={listRef}
            data={layout.months}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            getItemLayout={getItemLayout}
            initialScrollIndex={pastMonths}
            initialNumToRender={3}
            maxToRenderPerBatch={3}
            windowSize={5}
            horizontal={horizontal}
            pagingEnabled={pagingEnabled}
            // Side by side the list is as tall as its tallest month.
            style={horizontal ? styles.horizontal : undefined}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={VIEWABILITY}
            contentContainerStyle={contentContainerStyle}
          />
        )}
      </View>
    );
  }
);

function keyExtractor(month: MonthString): string {
  return month;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  horizontal: { flexGrow: 0 },
  header: { justifyContent: 'center' },
  headerText: { fontSize: 17, fontWeight: '700' },
});
