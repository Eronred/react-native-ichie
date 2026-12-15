import * as React from 'react';
import { I18nManager, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { GestureResponderEvent, StyleProp, TextStyle, ViewStyle } from 'react-native';

import { TimelineEditing, TimelineEventBox, TimelineGrid } from './TimelineEventBox';
import type { TimelineEventAppearance } from './TimelineEventBox';
import { TimelineAllDay, TimelineDays } from './TimelineHeader';
import { TouchLock } from './TouchLock';
import { DateString } from './core/date';
import {
  AllDayEvent,
  TimelineColumn,
  TimelineEvent,
  TimelineSlot,
  formatHour,
  formatMinutes,
  layoutAllDay,
  layoutTimeline,
  slotAt,
  snapMinutes,
} from './core/timeline';
import { useCalendarAppearance } from './theme';
import { useToday } from './today';

const HOURS_WIDTH = 52;
// Room above the first hour line for the top half of its label.
const GRID_TOP = 8;
// Height of the time beside the "now" line.
const NOW_LABEL = 18;
const NONE: readonly never[] = [];

export interface TimelineProps<
  T extends TimelineEvent = TimelineEvent,
  A extends AllDayEvent = AllDayEvent,
> {
  /** The events of the day. For several days side by side give `columns` instead. */
  events?: readonly T[];
  /**
   * One column per day, each with its own events. The hours are drawn once; with more
   * than one column a row of weekdays and day numbers is drawn above them.
   */
  columns?: readonly TimelineColumn<T>[];
  /**
   * Events without hours, in a strip above the hours that does not scroll. With
   * `columns` each is drawn across the days from its `start` to its `end`; without,
   * all of them are shown.
   */
  allDayEvents?: readonly A[];
  /** Rows of the all-day strip; what does not fit is counted as "+N". Default 3. */
  maxAllDayRows?: number;
  onAllDayPress?: (event: A) => void;
  /** First and last hour shown. Default 0 and 24. */
  startHour?: number;
  endHour?: number;
  /** Height of one hour in points. Default 60. */
  hourHeight?: number;
  /** "9 AM" instead of "09:00". */
  hour12?: boolean;
  /**
   * Minutes from midnight of the "now" line; leave out for no line. With `columns` it
   * is drawn in the column of `today` only.
   */
  now?: number;
  /** The day highlighted in the row of days. Default: the device's today. */
  today?: DateString;
  /** Locale of the weekday names in the row of days. */
  locale?: string;
  /** A day in the row of days was pressed. */
  onDatePress?: (date: DateString) => void;
  /** Hour scrolled to at first. Default: an hour before the first event. */
  initialHour?: number;
  onEventPress?: (event: T) => void;
  /** Not called when the timeline is editable: there a long press selects the event. */
  onEventLongPress?: (event: T) => void;
  /**
   * Makes the events editable. A long press selects an event, which can then be dragged
   * to another time (and, with `columns`, another day) or resized by its top and bottom
   * edge; a tap on an empty spot deselects it. Called once when the finger lifts, and
   * only if something changed. `change.date` is the day the event is on now, when the
   * timeline knows its dates.
   */
  onEventChange?: (event: T, change: TimelineSlot) => void;
  /** A long press on an empty spot: a slot of `createDuration` that starts there. */
  onEventCreate?: (slot: TimelineSlot) => void;
  /** Length in minutes of the slot of `onEventCreate`. Default 60. */
  createDuration?: number;
  /** Dragged and created events start and end on multiples of this. Default 15. */
  snapMinutes?: number;
  /** The shortest an event can be resized to, in minutes. Default 15. */
  minDuration?: number;
  /**
   * An event was picked up (true) or put down (false). The timeline stops its own
   * scrolling meanwhile; stop the pager or sheet you put it in the same way.
   */
  onDragChange?: (dragging: boolean) => void;
  /**
   * An empty spot was pressed: minutes from midnight, rounded to the quarter hour, and
   * the day of the column when the timeline knows its dates.
   */
  onBackgroundPress?: (minutes: number, date?: DateString) => void;
  /**
   * How events are drawn. `filled`: a block of the event's color. `tinted`: a wash of
   * it behind a bar of it, with the text in the palette's `text`. Default `filled`.
   */
  eventAppearance?: TimelineEventAppearance;
  /**
   * The row of weekdays and day numbers above `columns`. Default: with more than one
   * column.
   */
  showDays?: boolean;
  /** A short text above the hours, beside the row of days, e.g. a time zone. */
  gutterLabel?: string;
  /** An event that is put down glides to its slot. Default true. */
  animated?: boolean;
  /** Replaces the content of an event box. The box is positioned and sized for you. */
  renderEvent?: (event: T, size: { width: number; height: number }) => React.ReactNode;
  hourStyle?: StyleProp<TextStyle>;
  /** Color of the hour lines. Default: the palette's `line`. */
  lineColor?: string;
  /** Color of the "now" line. Default: the palette's `now`. */
  nowColor?: string;
  style?: StyleProp<ViewStyle>;
  /** Style of the scrolling content, e.g. padding below the last hour. */
  contentContainerStyle?: StyleProp<ViewStyle>;
}

/**
 * A day, or several side by side, against the hours: events are boxes as tall as they
 * are long, side by side where they overlap.
 */
export function Timeline<
  T extends TimelineEvent = TimelineEvent,
  A extends AllDayEvent = AllDayEvent,
>({
  events = NONE,
  columns,
  allDayEvents = NONE,
  maxAllDayRows = 3,
  onAllDayPress,
  startHour = 0,
  endHour = 24,
  hourHeight = 60,
  hour12 = false,
  now,
  today,
  locale,
  onDatePress,
  initialHour,
  onEventPress,
  onEventLongPress,
  onEventChange,
  onEventCreate,
  createDuration = 60,
  snapMinutes: snap = 15,
  minDuration = 15,
  onDragChange,
  onBackgroundPress,
  eventAppearance = 'filled',
  showDays,
  gutterLabel,
  animated = true,
  renderEvent,
  hourStyle,
  lineColor,
  nowColor,
  style,
  contentContainerStyle,
}: TimelineProps<T, A>) {
  const { palette } = useCalendarAppearance();
  const resolvedToday = useToday(today);
  const [width, setWidth] = React.useState(0);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  // The finger of the long press that selected an event is still down.
  const [armed, setArmed] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);

  // A single day is one column without a date.
  const days = React.useMemo<readonly { date?: DateString; events: readonly T[] }[]>(
    () => columns ?? [{ events }],
    [columns, events]
  );
  const dates = React.useMemo(() => days.map((day) => day.date), [days]);
  const layouts = React.useMemo(() => days.map((day) => layoutTimeline(day.events)), [days]);
  const allDay = React.useMemo(
    () => layoutAllDay(allDayEvents, dates, Math.max(1, maxAllDayRows)),
    [allDayEvents, dates, maxAllDayRows]
  );

  const hours = Math.max(1, endHour - startHour);
  const minuteHeight = hourHeight / 60;
  const firstMinute = startHour * 60;
  const lastMinute = endHour * 60;
  const columnWidth = width / days.length;
  // A single day keeps a margin beside its events; columns fill the width.
  const endInset = columns ? 0 : 8;
  const showsDays = columns !== undefined && (showDays ?? columns.length > 1);
  const line = lineColor ?? palette.line;
  const nowLine = nowColor ?? palette.now;
  const nowDay = columns ? dates.indexOf(resolvedToday) : 0;

  const grid = React.useMemo<TimelineGrid>(
    () => ({
      columnWidth,
      minuteHeight,
      bounds: { start: firstMinute, end: lastMinute },
      snap: Math.max(1, snap),
      minDuration,
      animated,
    }),
    [columnWidth, minuteHeight, firstMinute, lastMinute, snap, minDuration, animated]
  );

  const edit = React.useMemo<TimelineEditing<T> | undefined>(
    () =>
      onEventChange && {
        onChange: onEventChange,
        onSelect: (id) => {
          setSelectedId(id);
          setArmed(true);
          setDragging(false);
        },
        onHoldEnd: () => setArmed(false),
        onDragChange: setDragging,
      },
    [onEventChange]
  );
  // An event that is gone is not selected: its box can no longer say the finger lifted.
  const selected =
    selectedId !== null && days.some((day) => day.events.some((e) => e.id === selectedId))
      ? selectedId
      : null;
  // From the long press until the finger lifts nothing else may move.
  const held = selected !== null && (armed || dragging);
  // Told only when it changes: the pages next to this one must not undo its lock.
  const reportHeld = React.useEffectEvent((now: boolean) => onDragChange?.(now));
  const wasHeld = React.useRef(false);
  React.useEffect(() => {
    if (held === wasHeld.current) return;
    wasHeld.current = held;
    reportHeld(held);
  }, [held]);

  // Read once: the list opens here and is then left to the user.
  const [initialOffset] = React.useState(() => {
    const starts = days.flatMap((day) => day.events.map((e) => e.start));
    const hour = initialHour ?? (starts.length > 0 ? Math.floor(Math.min(...starts) / 60) - 1 : 8);
    return { x: 0, y: Math.max(0, (hour - startHour) * hourHeight) };
  });

  /** The minute and the day under a touch on the background. */
  const pointAt = (e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent;
    const fromStart = I18nManager.isRTL ? width + endInset - locationX : locationX - HOURS_WIDTH;
    const day = Math.min(Math.max(Math.floor(fromStart / columnWidth), 0), days.length - 1);
    return { minutes: firstMinute + (locationY - GRID_TOP) / minuteHeight, date: dates[day] };
  };

  return (
    <TouchLock locked={held} style={[styles.root, style]}>
      {(showsDays || allDay.rows > 0) && (
        <View style={[styles.top, { paddingEnd: endInset, borderBottomColor: line }]}>
          {gutterLabel !== undefined && (
            <Text numberOfLines={1} style={[styles.gutterLabel, { color: palette.textMuted }]}>
              {gutterLabel}
            </Text>
          )}
          {showsDays && (
            <TimelineDays
              dates={columns.map((column) => column.date)}
              today={resolvedToday}
              locale={locale}
              onDatePress={onDatePress}
            />
          )}
          {allDay.rows > 0 && (
            <TimelineAllDay
              layout={allDay}
              tinted={eventAppearance === 'tinted'}
              onPress={onAllDayPress}
            />
          )}
        </View>
      )}
      <ScrollView
        scrollEnabled={!held}
        contentContainerStyle={contentContainerStyle}
        contentOffset={initialOffset}>
        <Pressable
          accessible={false}
          style={{ height: hours * hourHeight + GRID_TOP * 2 }}
          disabled={!onBackgroundPress && !onEventCreate && !edit}
          onPress={(e) => {
            if (selected !== null) return setSelectedId(null);
            const { minutes, date } = pointAt(e);
            onBackgroundPress?.(Math.max(0, snapMinutes(minutes, 15)), date);
          }}
          onLongPress={
            onEventCreate &&
            ((e) => {
              const { minutes, date } = pointAt(e);
              const slot = slotAt(minutes, createDuration, grid.bounds, grid.snap);
              onEventCreate(date === undefined ? slot : { ...slot, date });
            })
          }>
          <View style={styles.grid} pointerEvents="box-none">
            {Array.from({ length: hours + 1 }, (_, i) => (
              <View key={i} pointerEvents="none" style={[styles.hour, { top: i * hourHeight }]}>
                <Text style={[styles.hourText, { color: palette.textMuted }, hourStyle]}>
                  {formatHour(startHour + i, hour12)}
                </Text>
                <View style={[styles.line, { backgroundColor: line }]} />
              </View>
            ))}
            <View pointerEvents="none" style={[styles.gutterLine, { backgroundColor: line }]} />
            <View
              style={[styles.events, { end: endInset }]}
              pointerEvents="box-none"
              onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
              {days.slice(1).map((_, i) => (
                <View
                  key={i}
                  pointerEvents="none"
                  style={[
                    styles.separator,
                    { start: `${((i + 1) / days.length) * 100}%`, backgroundColor: line },
                  ]}
                />
              ))}
              {width > 0 &&
                layouts.map((boxes, day) =>
                  boxes.map((box) => (
                    <TimelineEventBox
                      key={box.event.id}
                      box={box}
                      day={day}
                      dates={dates}
                      grid={grid}
                      hour12={hour12}
                      appearance={eventAppearance}
                      selected={box.event.id === selected}
                      edit={edit}
                      onPress={onEventPress}
                      onLongPress={onEventLongPress}
                      renderEvent={renderEvent}
                    />
                  ))
                )}
              {now !== undefined && nowDay >= 0 && now >= firstMinute && now <= lastMinute && (
                <View
                  pointerEvents="none"
                  style={[
                    styles.now,
                    {
                      top: (now - firstMinute) * minuteHeight,
                      start: `${(nowDay / days.length) * 100}%`,
                      width: `${100 / days.length}%`,
                    },
                  ]}>
                  <View style={[styles.nowDot, { backgroundColor: nowLine }]} />
                  <View style={[styles.nowLine, { backgroundColor: nowLine }]} />
                </View>
              )}
            </View>
            {now !== undefined && nowDay >= 0 && now >= firstMinute && now <= lastMinute && (
              <Text
                pointerEvents="none"
                numberOfLines={1}
                style={[
                  styles.nowLabel,
                  {
                    top: (now - firstMinute) * minuteHeight - NOW_LABEL / 2,
                    backgroundColor: nowLine,
                    color: palette.onEvent,
                  },
                ]}>
                {formatMinutes(now, hour12)}
              </Text>
            )}
          </View>
        </Pressable>
      </ScrollView>
    </TouchLock>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, flexShrink: 1 },
  top: { paddingStart: HOURS_WIDTH, borderBottomWidth: StyleSheet.hairlineWidth },
  grid: { flex: 1, marginTop: GRID_TOP },
  hour: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center' },
  hourText: {
    width: HOURS_WIDTH,
    paddingEnd: 8,
    marginTop: -8,
    fontSize: 11,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  events: { position: 'absolute', top: 0, bottom: 0, start: HOURS_WIDTH },
  separator: { position: 'absolute', top: 0, bottom: 0, width: StyleSheet.hairlineWidth },
  gutterLabel: {
    position: 'absolute',
    start: 0,
    top: 12,
    width: HOURS_WIDTH,
    fontSize: 10,
    textAlign: 'center',
  },
  gutterLine: {
    position: 'absolute',
    top: -GRID_TOP,
    bottom: -GRID_TOP,
    start: HOURS_WIDTH,
    width: StyleSheet.hairlineWidth,
  },
  now: { position: 'absolute', flexDirection: 'row', alignItems: 'center', marginTop: -6 },
  nowDot: { width: 3, height: 12, borderRadius: 1.5 },
  nowLabel: {
    position: 'absolute',
    start: 4,
    width: HOURS_WIDTH - 8,
    height: NOW_LABEL,
    lineHeight: NOW_LABEL,
    borderRadius: 5,
    overflow: 'hidden',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  nowLine: { flex: 1, height: 1.5 },
});
