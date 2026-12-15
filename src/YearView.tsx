import * as React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

import { CalendarGrid } from './CalendarGrid';
import { MonthString, monthOf } from './core/date';
import { buildYearGrid } from './core/grid';
import { formatMonth } from './core/locale';
import { composeThemes, useCalendarAppearance } from './theme';
import type { CalendarProps, CalendarTheme } from './types';

const TITLE_ROWS = 2;
// Days are small here: no padding around them, and text that fits a 16-point cell.
const YEAR_THEME: CalendarTheme = { day: { fontSize: 10, inset: 0, dotSize: 2, dotOffset: 0 } };
const MONTH_NAME = { month: 'long' } as const;

export interface YearViewProps extends Pick<
  CalendarProps,
  | 'firstDay'
  | 'locale'
  | 'today'
  | 'minDate'
  | 'maxDate'
  | 'days'
  | 'theme'
  | 'selectionMode'
  | 'selection'
  | 'onSelectionChange'
  | 'onDayPress'
  | 'onDayLongPress'
  | 'renderer'
  | 'haptics'
> {
  year: number;
  /** @default 3 */
  monthsPerRow?: number;
  /** A month's title, or one of its days when there is no `onDayPress`, was pressed. */
  onMonthPress?: (month: MonthString) => void;
  monthTitleStyle?: StyleProp<TextStyle>;
  /** Known width, to draw on the first frame; otherwise it is measured. */
  width?: number;
  style?: StyleProp<ViewStyle>;
}

/** Twelve months at a glance, drawn as one grid. */
export function YearView({
  year,
  monthsPerRow = 3,
  firstDay = 1,
  locale,
  theme,
  onMonthPress,
  onDayPress,
  monthTitleStyle,
  width: givenWidth,
  style,
  ...grid
}: YearViewProps) {
  const { palette } = useCalendarAppearance();
  const [measured, setMeasured] = React.useState(0);
  const width = givenWidth ?? measured;
  const layout = React.useMemo(
    () => buildYearGrid(year, { firstDay, monthsPerRow, titleRows: TITLE_ROWS }),
    [year, firstDay, monthsPerRow]
  );
  const yearTheme = React.useMemo(() => composeThemes(YEAR_THEME, theme), [theme]);
  const cell = width / layout.columns;

  return (
    <View
      style={style}
      onLayout={
        givenWidth === undefined ? (e) => setMeasured(e.nativeEvent.layout.width) : undefined
      }>
      {width > 0 && (
        <>
          <CalendarGrid
            {...grid}
            grid={layout}
            width={width}
            firstDay={firstDay}
            locale={locale}
            theme={yearTheme}
            showWeekdays={false}
            onDayPress={onDayPress ?? ((info) => onMonthPress?.(monthOf(info.date)))}
          />
          {layout.titles.map(({ month, row, column }) => (
            <Pressable
              key={month}
              accessibilityRole="button"
              disabled={!onMonthPress}
              onPress={() => onMonthPress?.(month)}
              style={[
                styles.title,
                {
                  top: row * cell,
                  start: column * cell,
                  width: cell * 7,
                  height: cell * TITLE_ROWS,
                },
              ]}>
              <Text
                numberOfLines={1}
                style={[styles.titleText, { color: palette.text }, monthTitleStyle]}>
                {formatMonth(month, locale, MONTH_NAME)}
              </Text>
            </Pressable>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { position: 'absolute', justifyContent: 'flex-end', paddingBottom: 2 },
  titleText: { fontSize: 14, fontWeight: '700', textAlign: 'left' },
});
