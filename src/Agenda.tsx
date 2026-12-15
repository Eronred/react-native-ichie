import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

import { AgendaList, AgendaListProps } from './AgendaList';
import { CalendarProvider } from './CalendarProvider';
import { ExpandableCalendar } from './ExpandableCalendar';
import { DateString } from './core/date';
import { useCalendarAppearance } from './theme';
import type { DayData, ExpandableCalendarProps } from './types';

export interface AgendaProps<T> extends Pick<
  AgendaListProps<T>,
  | 'renderItem'
  | 'keyExtractor'
  | 'renderSectionHeader'
  | 'locale'
  | 'itemHeight'
  | 'sectionHeaderHeight'
> {
  /** Items of each day, keyed by 'YYYY-MM-DD'. Days without items are left out of the list. */
  items: Readonly<Record<DateString, readonly T[]>>;
  date?: DateString;
  defaultDate?: DateString;
  onDateChange?: (date: DateString) => void;
  /** Color of the dot under days that have items. Default: the palette's `mark`; null for no dots. */
  dotColor?: ColorValue | null;
  /** Anything else for the calendar on top: theme, firstDay, today, … */
  calendarProps?: Omit<ExpandableCalendarProps, 'date' | 'locale'>;
  style?: StyleProp<ViewStyle>;
  calendarStyle?: StyleProp<ViewStyle>;
}

/**
 * A week strip that opens into a month, above the list of every day's items. The two
 * share one date: pick a day and the list scrolls to it, scroll the list and the
 * calendar follows.
 */
export function Agenda<T>({
  items,
  date,
  defaultDate,
  onDateChange,
  dotColor: ownDotColor,
  calendarProps,
  locale,
  style,
  calendarStyle,
  ...list
}: AgendaProps<T>) {
  const { palette } = useCalendarAppearance();
  const dotColor = ownDotColor === undefined ? palette.mark : ownDotColor;
  const sections = React.useMemo(
    () =>
      Object.keys(items)
        .filter((day) => items[day].length > 0)
        .sort()
        .map((day) => ({ date: day, data: items[day] })),
    [items]
  );
  const given = calendarProps?.days;
  const days = React.useMemo(() => {
    if (dotColor === null) return given;
    const marked: Record<DateString, DayData> = {};
    for (const section of sections) marked[section.date] = { dots: [dotColor] };
    return { ...marked, ...given };
  }, [sections, dotColor, given]);

  return (
    <CalendarProvider date={date} defaultDate={defaultDate} onDateChange={onDateChange}>
      <View style={[styles.agenda, style]}>
        {/* The style goes around the calendar, so padding does not change the width it measures. */}
        <View style={calendarStyle}>
          <ExpandableCalendar {...calendarProps} locale={locale} days={days} />
        </View>
        <AgendaList {...list} locale={locale} sections={sections} style={styles.list} />
      </View>
    </CalendarProvider>
  );
}

const styles = StyleSheet.create({
  agenda: { flex: 1 },
  list: { flex: 1 },
});
