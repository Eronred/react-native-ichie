import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { useSharedDate } from './CalendarProvider';
import { InfinitePager, usePagerOrigin } from './InfinitePager';
import { Timeline, TimelineProps } from './Timeline';
import { DateString, addDays, diffDays, startOfWeek } from './core/date';
import type { AllDayEvent, TimelineEvent } from './core/timeline';
import { useRequestedState, useWidth } from './state';
import { useToday } from './today';

const NONE: readonly never[] = [];

export interface TimelineListProps<
  T extends TimelineEvent = TimelineEvent,
  A extends AllDayEvent = AllDayEvent,
> extends Omit<TimelineProps<T, A>, 'events' | 'columns' | 'style'> {
  /** Events of each day, keyed by 'YYYY-MM-DD'. */
  events: Readonly<Record<DateString, readonly T[]>>;
  /** The day shown; inside a `CalendarProvider` it can be left out. */
  date?: DateString;
  /** A swipe settled on another page, or a day in the row of days was pressed. */
  onDateChange?: (date: DateString) => void;
  /**
   * Days side by side on a page, e.g. 3 or 7. A swipe moves by that many days, and a
   * page of 7 is a week that starts on `firstDay`. Default 1.
   */
  days?: number;
  /** First day of the week, 0 = Sunday … 6 = Saturday. Default 1. */
  firstDay?: number;
  style?: StyleProp<ViewStyle>;
}

/** A `Timeline` of one or more days per page, paged by swiping sideways. */
export function TimelineList<
  T extends TimelineEvent = TimelineEvent,
  A extends AllDayEvent = AllDayEvent,
>({
  events,
  date: ownDate,
  onDateChange,
  days: daysProp = 1,
  firstDay = 1,
  today,
  onDatePress,
  onDragChange,
  style,
  ...timeline
}: TimelineListProps<T, A>) {
  const days = Math.max(1, Math.round(daysProp));
  const resolvedToday = useToday(today);
  const [initial] = React.useState(resolvedToday);
  const [requested, shareDate] = useSharedDate(ownDate, onDateChange);
  const [date, setDate] = useRequestedState(requested ?? initial);
  const [width, onLayout] = useWidth(undefined);
  // An event dragged sideways must not turn the page.
  const [dragging, setDragging] = React.useState(false);

  // Pages are counted in steps of `days` from the origin, so a date stays on its page.
  const pageStart = days === 7 ? startOfWeek(date, firstDay) : date;
  const [origin, offset] = usePagerOrigin(pageStart, (from) => {
    const pages = diffDays(pageStart, from) / days;
    // Weeks that began on another day: not a whole number, so the pager starts again.
    return days === 7 && !Number.isInteger(pages) ? Infinity : Math.floor(pages);
  });

  const goTo = (next: DateString) => {
    setDate(next);
    shareDate(next);
  };

  return (
    <View style={[styles.pager, style]} onLayout={onLayout}>
      {width > 0 && (
        <InfinitePager
          key={origin}
          offset={offset}
          onOffsetChange={(page) => goTo(addDays(date, (page - offset) * days))}
          width={width}
          scrollEnabled={!dragging}
          renderPage={(page) => (
            <TimelinePage
              {...timeline}
              start={addDays(origin, page * days)}
              days={days}
              width={width}
              events={events}
              today={resolvedToday}
              onDragChange={(active) => {
                setDragging(active);
                onDragChange?.(active);
              }}
              onDatePress={(pressed) => {
                onDatePress?.(pressed);
                goTo(pressed);
              }}
            />
          )}
          style={styles.list}
        />
      )}
    </View>
  );
}

interface TimelinePageProps<T extends TimelineEvent, A extends AllDayEvent> extends Omit<
  TimelineProps<T, A>,
  'events' | 'columns' | 'style'
> {
  start: DateString;
  days: number;
  width: number;
  events: Readonly<Record<DateString, readonly T[]>>;
}

function TimelinePage<T extends TimelineEvent, A extends AllDayEvent>({
  start,
  days,
  width,
  events,
  ...timeline
}: TimelinePageProps<T, A>) {
  const columns = React.useMemo(
    () =>
      Array.from({ length: days }, (_, i) => {
        const date = addDays(start, i);
        return { date, events: events[date] ?? NONE };
      }),
    [start, days, events]
  );
  return (
    <View style={{ width }}>
      <Timeline {...timeline} columns={columns} />
    </View>
  );
}

const styles = StyleSheet.create({
  pager: { flex: 1 },
  list: { flex: 1 },
});
