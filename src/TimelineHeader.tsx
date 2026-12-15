import * as React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DateString, weekdayOf } from './core/date';
import { formatDate, weekdayName } from './core/locale';
import type { AllDayEvent, AllDayLayout } from './core/timeline';
import { useCalendarAppearance } from './theme';

const ALL_DAY_ROW = 22;

/** `index` of `count` equal columns, as a share of the width. */
const share = (index: number, count: number) => `${(index / count) * 100}%` as const;

interface TimelineDaysProps {
  dates: readonly DateString[];
  today: DateString;
  locale?: string;
  onDatePress?: (date: DateString) => void;
}

// From this many days on, a column is too narrow for "Fri 17" on one line.
const STACKED_FROM = 5;

/** The weekday and day number above each column of a timeline of several days. */
export function TimelineDays({ dates, today, locale, onDatePress }: TimelineDaysProps) {
  const { palette } = useCalendarAppearance();
  const stacked = dates.length >= STACKED_FROM;
  return (
    <View style={styles.days}>
      {dates.map((date) => {
        const isToday = date === today;
        return (
          <Pressable
            key={date}
            accessibilityRole="button"
            accessibilityLabel={formatDate(date, locale)}
            accessibilityState={{ selected: isToday }}
            disabled={!onDatePress}
            style={[styles.day, !stacked && styles.inline]}
            onPress={() => onDatePress?.(date)}>
            <Text
              numberOfLines={1}
              style={[
                stacked ? styles.weekday : styles.inlineText,
                { color: isToday && !stacked ? palette.text : palette.textMuted },
              ]}>
              {weekdayName(weekdayOf(date), 'short', locale)}
            </Text>
            <View
              style={[
                stacked ? styles.number : styles.inlineNumber,
                isToday && { backgroundColor: palette.accent },
                isToday && !stacked && styles.inlineToday,
              ]}>
              <Text
                style={[
                  stacked ? styles.numberText : styles.inlineText,
                  {
                    color: isToday ? palette.onAccent : stacked ? palette.text : palette.textMuted,
                  },
                ]}>
                {Number(date.slice(8))}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

interface TimelineAllDayProps<E extends AllDayEvent> {
  layout: AllDayLayout<E>;
  /** A wash of the event's color behind a bar of it, instead of a block of it. */
  tinted?: boolean;
  onPress?: (event: E) => void;
}

/** The all-day events of a timeline: bars across the days they cover, stacked in rows. */
export function TimelineAllDay<E extends AllDayEvent>({
  layout,
  tinted = false,
  onPress,
}: TimelineAllDayProps<E>) {
  const { palette } = useCalendarAppearance();
  const { bars, rows, more } = layout;
  const count = more.length;
  return (
    <View style={{ height: rows * ALL_DAY_ROW }}>
      {bars.map(({ event, row, column, span }) => (
        <Pressable
          key={event.id}
          accessibilityRole="button"
          accessibilityLabel={event.title}
          disabled={!onPress}
          style={[
            styles.bar,
            {
              top: row * ALL_DAY_ROW,
              start: share(column, count),
              width: share(span, count),
            },
          ]}
          onPress={() => onPress?.(event)}>
          <View
            style={[
              styles.barBody,
              { backgroundColor: tinted ? palette.surface : (event.color ?? palette.event) },
            ]}>
            {tinted && (
              <>
                <View style={[styles.wash, { backgroundColor: event.color ?? palette.event }]} />
                <View style={[styles.edge, { backgroundColor: event.color ?? palette.event }]} />
              </>
            )}
            <Text
              numberOfLines={1}
              style={[
                styles.barText,
                tinted && styles.tintedText,
                { color: tinted ? palette.text : palette.onEvent },
              ]}>
              {event.title}
            </Text>
          </View>
        </Pressable>
      ))}
      {more.map(
        (hidden, column) =>
          hidden > 0 && (
            <Text
              key={column}
              numberOfLines={1}
              style={[
                styles.more,
                {
                  top: (rows - 1) * ALL_DAY_ROW,
                  start: share(column, count),
                  width: share(1, count),
                  color: palette.textMuted,
                },
              ]}>
              +{hidden}
            </Text>
          )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  days: { flexDirection: 'row', paddingVertical: 4 },
  day: { flex: 1, alignItems: 'center' },
  inline: { flexDirection: 'row', justifyContent: 'center', columnGap: 4, paddingVertical: 4 },
  inlineText: { fontSize: 15, fontWeight: '500', fontVariant: ['tabular-nums'] },
  inlineNumber: { height: 28, justifyContent: 'center' },
  inlineToday: { minWidth: 28, paddingHorizontal: 6, borderRadius: 8, alignItems: 'center' },
  weekday: { fontSize: 11 },
  number: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  bar: { position: 'absolute', height: ALL_DAY_ROW, paddingEnd: 2, paddingBottom: 2 },
  barBody: { flex: 1, borderRadius: 4, overflow: 'hidden' },
  wash: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, opacity: 0.28 },
  edge: { position: 'absolute', top: 0, bottom: 0, start: 0, width: 3.5 },
  tintedText: { paddingStart: 8 },
  barText: {
    paddingHorizontal: 4,
    fontSize: 11,
    fontWeight: '700',
    lineHeight: ALL_DAY_ROW - 4,
    textAlign: 'left',
  },
  more: {
    position: 'absolute',
    lineHeight: ALL_DAY_ROW - 2,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
});
