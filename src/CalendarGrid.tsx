import * as React from 'react';
import { I18nManager, StyleSheet, Text, View } from 'react-native';

import { JsGrid } from './JsGrid';
import { getNativeGridView, toNativePayload } from './NativeGrid';
import { monthOf, weekNumberOf, weekdayOf } from './core/date';
import { WeekdayFormat, weekdayName } from './core/locale';
import { Selection, dragSelection, nextSelection } from './core/selection';
import { DaysDragContext } from './gestures';
import { CellModel, GridModel, GridModelInput, buildGridModel } from './model';
import { useCalendarAppearance, useCellTheme } from './theme';
import { useToday } from './today';
import type { CalendarProps, DayInfo, WeekdayInfo } from './types';

const EMPTY: Selection = [];

// Resolved once: null on web and wherever the native view is not installed.
const NativeGridView = getNativeGridView();

/** Grid height for a number of rows; shared with `CalendarList`, which needs it before rendering. */
export function gridHeightFor(
  rows: number,
  width: number,
  cellHeight: number | 'square',
  gap: number,
  columns = 7
): number {
  const h = cellHeight === 'square' ? (width - gap * (columns - 1)) / columns : cellHeight;
  return rows * h + (rows - 1) * gap;
}

const WEEK_NUMBER_WIDTH = 28;

/** Width left for the grid itself: the week number column takes its share first. */
export function gridWidthFor(width: number, showWeekNumbers: boolean | undefined): number {
  return showWeekNumbers ? Math.max(0, width - WEEK_NUMBER_WIDTH) : width;
}

interface WeekdayRowProps {
  days: readonly WeekdayInfo[];
  gap: number;
  weekdayStyle: CalendarProps['weekdayStyle'];
  renderWeekday: CalendarProps['renderWeekday'];
  /** The grid below has a week number column in front of it. */
  showWeekNumbers?: boolean;
}

export function WeekdayRow({
  days,
  gap,
  weekdayStyle,
  renderWeekday,
  showWeekNumbers,
}: WeekdayRowProps) {
  const { palette } = useCalendarAppearance();
  return (
    <View style={[styles.weekdays, { columnGap: gap }]}>
      {showWeekNumbers && <View style={{ width: WEEK_NUMBER_WIDTH - gap }} />}
      {days.map((info) => (
        <View key={info.weekday} style={styles.weekday}>
          {renderWeekday ? (
            renderWeekday(info)
          ) : (
            <Text
              numberOfLines={1}
              style={[styles.weekdayText, { color: palette.textMuted }, weekdayStyle]}>
              {info.label}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
}

/** The weekday row of a month: one entry per column, in display order. */
export function weekdayInfos(
  firstDay: number,
  format: WeekdayFormat,
  locale?: string
): WeekdayInfo[] {
  return Array.from({ length: 7 }, (_, i) => {
    const weekday = (firstDay + i) % 7;
    return { weekday, label: weekdayName(weekday, format, locale) };
  });
}

/** `weekdayInfos`, kept between renders. */
export function useWeekdays(
  firstDay: number,
  format: WeekdayFormat,
  locale?: string
): WeekdayInfo[] {
  return React.useMemo(() => weekdayInfos(firstDay, format, locale), [firstDay, format, locale]);
}

function toDayInfo(cell: CellModel): DayInfo {
  return {
    date: cell.date,
    day: cell.day,
    weekday: cell.weekday,
    isToday: cell.isToday,
    isOutside: cell.isOutside,
    isDisabled: cell.isDisabled,
    selection: cell.selection,
    data: cell.data,
  };
}

export type CalendarGridProps = Omit<CalendarProps, 'width' | 'style'> & {
  /** Always known by the parent, so the grid is drawn on the first frame. */
  width: number;
  style?: CalendarProps['style'];
  /** A ready arrangement of days instead of a month or a week: what `YearView` draws. */
  grid?: GridModelInput['grid'];
};

/**
 * One static month or week: the weekday row and the grid. It holds no state: the page
 * shown and the selection come from `Calendar` or `CalendarList` around it.
 */
export function CalendarGrid(props: CalendarGridProps) {
  const {
    mode = 'month',
    firstDay = 1,
    locale,
    minDate,
    maxDate,
    disabledByDefault = false,
    disabledWeekdays,
    showOutsideDays = true,
    fixedWeeks = false,
    columns,
    showWeekNumbers = false,
    weekNumberStyle,
    allowSelectionOutOfRange = false,
    selectionMode = 'none',
    onSelectionChange,
    days,
    theme: ownTheme,
    cellHeight = 'square',
    gap = 0,
    showWeekdays = true,
    weekdayFormat = 'short',
    weekdayStyle,
    renderWeekday,
    renderer = 'auto',
    renderDay,
    onDayPress,
    onDayLongPress,
    grid,
    dragToSelect = false,
    haptics = false,
    animated = true,
    style,
    width,
    selection = EMPTY,
  } = props;

  const theme = useCellTheme(ownTheme);
  const { fontScale } = useCalendarAppearance();
  const today = useToday(props.today);
  const date = props.date ?? today;
  const month = props.month ?? monthOf(date);

  const model = React.useMemo(
    () =>
      buildGridModel({
        mode,
        month,
        date,
        firstDay,
        locale,
        today,
        minDate,
        maxDate,
        disabledByDefault,
        disabledWeekdays,
        showOutsideDays,
        fixedWeeks,
        columns,
        allowSelectionOutOfRange,
        selectionMode,
        selection,
        days,
        theme,
        fontScale,
        grid,
      }),
    [
      mode,
      month,
      date,
      firstDay,
      locale,
      today,
      minDate,
      maxDate,
      disabledByDefault,
      disabledWeekdays,
      showOutsideDays,
      fixedWeeks,
      columns,
      allowSelectionOutOfRange,
      selectionMode,
      selection,
      days,
      theme,
      fontScale,
      grid,
    ]
  );

  // Latest values for the stable press handlers below.
  const reportDrag = React.useContext(DaysDragContext);
  const latest = React.useRef({
    reportDrag,
    model,
    selection,
    selectionMode,
    onDayPress,
    onDayLongPress,
    onSelectionChange,
  });
  React.useLayoutEffect(() => {
    latest.current = {
      reportDrag,
      model,
      selection,
      selectionMode,
      onDayPress,
      onDayLongPress,
      onSelectionChange,
    };
  });

  const handlePress = React.useCallback((id: string) => {
    const l = latest.current;
    const cell = l.model.cells.find((c) => c.date === id);
    if (!cell || !cell.pressable) return;
    l.onDayPress?.(toDayInfo(cell));
    if (l.selectionMode !== 'none') {
      l.onSelectionChange?.(nextSelection(l.selectionMode, l.selection, id));
    }
  }, []);

  const handleLongPress = React.useCallback((id: string) => {
    const l = latest.current;
    const cell = l.model.cells.find((c) => c.date === id);
    if (!cell || !cell.pressable) return;
    l.onDayLongPress?.(toDayInfo(cell));
  }, []);

  // A drag selects from the day it began on; `base` is the selection it started from.
  const drag = React.useRef<{ anchor: string; base: Selection } | null>(null);
  const handleDrag = React.useCallback((id: string) => {
    const l = latest.current;
    if (!drag.current) {
      drag.current = { anchor: id, base: l.selection };
      l.reportDrag(true);
    }
    const { anchor, base } = drag.current;
    l.onSelectionChange?.(dragSelection(l.selectionMode, base, anchor, id));
  }, []);
  const handleDragEnd = React.useCallback(() => {
    if (!drag.current) return;
    drag.current = null;
    latest.current.reportDrag(false);
  }, []);
  const onNativeDrag = React.useCallback(
    (e: { nativeEvent: { id: string } }) => handleDrag(e.nativeEvent.id),
    [handleDrag]
  );
  const dragEnabled = dragToSelect && selectionMode !== 'none';

  const onNativePress = React.useCallback(
    (e: { nativeEvent: { id: string } }) => handlePress(e.nativeEvent.id),
    [handlePress]
  );
  const onNativeLongPress = React.useCallback(
    (e: { nativeEvent: { id: string } }) => handleLongPress(e.nativeEvent.id),
    [handleLongPress]
  );

  const weekShaped = model.columns === 7;
  const numbered = showWeekNumbers && weekShaped;
  const gridWidth = gridWidthFor(width, numbered);
  const gridHeight = gridHeightFor(model.rows, gridWidth, cellHeight, gap, model.columns);
  const resolvedCellHeight = (gridHeight - gap * (model.rows - 1)) / model.rows;
  const cellWidth = (gridWidth - gap * (model.columns - 1)) / model.columns;
  const ready = gridWidth > 0;

  const useNative = NativeGridView !== null && renderer !== 'js';
  // With the native view, `renderDay` only costs the days it returns something for:
  // those are laid over the grid, the rest are drawn natively.
  const custom = React.useMemo(
    () =>
      useNative && renderDay && ready
        ? model.cells.map((cell) =>
            cell.hidden
              ? null
              : customContent(
                  renderDay({
                    ...cell,
                    style: model.styles[cell.styleIndex],
                    width: cellWidth,
                    height: resolvedCellHeight,
                  })
                )
          )
        : null,
    [useNative, renderDay, ready, model, cellWidth, resolvedCellHeight]
  );
  const payload = React.useMemo(
    () =>
      useNative
        ? toNativePayload(
            model,
            custom?.map((content) => content !== null)
          )
        : null,
    [useNative, model, custom]
  );

  const weekdays = React.useMemo(
    () =>
      showWeekdays && weekShaped
        ? model.cells.slice(0, 7).map((cell): WeekdayInfo => {
            const weekday = weekdayOf(cell.date);
            return {
              weekday,
              label: weekdayName(weekday, weekdayFormat, locale),
              ...(mode === 'week' ? { date: cell.date, isToday: cell.isToday } : null),
            };
          })
        : null,
    [showWeekdays, weekShaped, model, weekdayFormat, locale, mode]
  );

  return (
    <View style={style}>
      {weekdays && (
        <WeekdayRow
          days={weekdays}
          gap={gap}
          weekdayStyle={weekdayStyle}
          renderWeekday={renderWeekday}
          showWeekNumbers={numbered}
        />
      )}
      {ready && (
        <View style={styles.body}>
          {numbered && (
            <WeekNumbers
              model={model}
              rowHeight={resolvedCellHeight}
              gap={gap}
              style={weekNumberStyle}
            />
          )}
          {NativeGridView && payload ? (
            <View>
              <NativeGridView
                style={{ width: gridWidth, height: gridHeight }}
                cells={payload.cells}
                styles={payload.styles}
                columns={model.columns}
                gap={gap}
                rtl={I18nManager.isRTL}
                dragEnabled={dragEnabled}
                haptics={haptics}
                animated={animated}
                onCellDrag={onNativeDrag}
                onCellDragEnd={handleDragEnd}
                onCellPress={onNativePress}
                onCellLongPress={onNativeLongPress}
              />
              {custom && (
                <CustomCells
                  model={model}
                  content={custom}
                  cellWidth={cellWidth}
                  cellHeight={resolvedCellHeight}
                  gap={gap}
                />
              )}
            </View>
          ) : (
            <JsGrid
              model={model}
              width={gridWidth}
              cellHeight={resolvedCellHeight}
              gap={gap}
              renderDay={renderDay}
              animated={animated}
              onCellPress={handlePress}
              onCellLongPress={handleLongPress}
              onCellDrag={dragEnabled ? handleDrag : undefined}
              onCellDragEnd={handleDragEnd}
            />
          )}
        </View>
      )}
    </View>
  );
}

/** What `renderDay` returned, or null when it leaves the day to the default drawing. */
function customContent(node: React.ReactNode): React.ReactNode {
  return node === undefined || node === false ? null : node;
}

interface CustomCellsProps {
  model: GridModel;
  content: readonly React.ReactNode[];
  cellWidth: number;
  cellHeight: number;
  gap: number;
}

/**
 * The `renderDay` cells, laid over the native grid. They take no touches: the grid under
 * them handles presses and accessibility for every day alike.
 */
function CustomCells({ model, content, cellWidth, cellHeight, gap }: CustomCellsProps) {
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {model.cells.map((cell, index) =>
        content[index] === null ? null : (
          <View
            key={cell.key}
            style={{
              position: 'absolute',
              start: (index % model.columns) * (cellWidth + gap),
              top: Math.floor(index / model.columns) * (cellHeight + gap),
              width: cellWidth,
              height: cellHeight,
              opacity: model.styles[cell.styleIndex].opacity,
            }}>
            {content[index]}
          </View>
        )
      )}
    </View>
  );
}

interface WeekNumbersProps {
  model: { cells: readonly { date: string; weekday: number }[]; rows: number };
  rowHeight: number;
  gap: number;
  style: CalendarProps['weekNumberStyle'];
}

/** ISO week number of each row: that of its Thursday, the day that decides the week. */
function WeekNumbers({ model, rowHeight, gap, style }: WeekNumbersProps) {
  const { palette } = useCalendarAppearance();
  return (
    <View style={{ width: WEEK_NUMBER_WIDTH, rowGap: gap }}>
      {Array.from({ length: model.rows }, (_, row) => {
        const week = model.cells.slice(row * 7, row * 7 + 7);
        const thursday = week.find((cell) => cell.weekday === 4) ?? week[0];
        return (
          <View key={row} style={[styles.weekNumber, { height: rowHeight }]}>
            <Text
              numberOfLines={1}
              style={[styles.weekNumberText, { color: palette.textFaint }, style]}>
              {weekNumberOf(thursday.date)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flexDirection: 'row' },
  weekNumber: { alignItems: 'center', justifyContent: 'center' },
  weekNumberText: { fontSize: 11, fontVariant: ['tabular-nums'] },
  weekdays: { flexDirection: 'row', marginBottom: 6 },
  weekday: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  weekdayText: { fontSize: 12 },
});
