import { Stack } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Calendar, formatDate, formatMinutes, formatMonth } from 'react-native-ichie';
import type { CalendarRef, CalendarTheme, DayData } from 'react-native-ichie';

import { MONTH, TODAY } from '../../lib/data';
import { CALENDARS, CALENDAR_NAMES, CalendarEvent, CalendarName } from '../../lib/events';
import { addEvent, eventsOn, removeEvent, useDayMarks, useEventsByDate } from '../../lib/store';
import { Screen } from '../../lib/ui';

// Each day lists what is special about it, in its calendar's color: the daily routine
// is left out.
const listed = (events: readonly CalendarEvent[]): DayData | undefined => {
  const lines = events
    .filter((e) => !e.repeats)
    .map((e) => ({ text: e.title, color: CALENDARS[e.calendar] }));
  return lines.length > 0 ? { lines } : undefined;
};

const theme: CalendarTheme = {
  day: {
    shape: 'roundedRect',
    cornerRadius: 10,
    inset: 1.5,
    labelAlign: 'topLeft',
    fontSize: 15,
    fontWeight: '600',
    textColor: '#1a1a1a',
    lineFontSize: 8.5,
    maxLines: 3,
  },
  outside: { opacity: 0.35 },
  today: { borderColor: '#111111', borderWidth: 1.5 },
  selected: { backgroundColor: '#ededf0' },
};

export default function AgendaScreen() {
  const ref = React.useRef<CalendarRef>(null);
  const [filter, setFilter] = React.useState<CalendarName | null>(null);
  const [month, setMonth] = React.useState(MONTH);
  const [date, setDate] = React.useState(TODAY);
  const selection = React.useMemo(() => [date], [date]);
  const all = useEventsByDate();
  const byDate = useEventsByDate(filter);
  const days = useDayMarks(byDate, listed);
  const dayEvents = eventsOn(byDate, date);
  const last = dayEvents[dayEvents.length - 1];

  const count = (calendar: CalendarName | null) =>
    eventsOn(all, date).filter((e) => calendar === null || e.calendar === calendar).length;

  return (
    <Screen style={styles.screen}>
      <Stack.Screen
        options={{
          // The month is the title of the page: the swipe is the navigation.
          title: formatMonth(month, 'en-US', { month: 'long', year: 'numeric' }),
          headerShadowVisible: false,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Today"
              hitSlop={8}
              onPress={() => {
                ref.current?.goTo(MONTH);
                setDate(TODAY);
              }}>
              <Text style={styles.headerButton}>Today</Text>
            </Pressable>
          ),
        }}
      />
      <Calendar
        ref={ref}
        month={month}
        onMonthChange={setMonth}
        today={TODAY}
        firstDay={0}
        locale="en-US"
        swipeable
        header={false}
        selectionMode="single"
        selection={selection}
        onSelectionChange={(s) => s.length > 0 && setDate(s[0])}
        days={days}
        theme={theme}
        cellHeight={68}
        fixedWeeks
        weekdayStyle={styles.weekday}
      />
      <View style={styles.divider} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipRow}
        contentContainerStyle={styles.chips}>
        {[null, ...CALENDAR_NAMES].map((calendar) => {
          const active = filter === calendar;
          const label = calendar ?? 'All';
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setFilter(calendar)}>
              {calendar !== null && (
                <View style={[styles.dot, { backgroundColor: CALENDARS[calendar] }]} />
              )}
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
              <Text style={[styles.chipCount, active && styles.chipTextActive]}>
                {count(calendar)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={styles.dayHeader}>
        <Text accessibilityRole="header" style={styles.dayTitle}>
          {formatDate(date, 'en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </Text>
        {/* Adding and removing change the shared sample data: every page shows it. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Remove last event"
          accessibilityState={{ disabled: last === undefined }}
          disabled={last === undefined}
          hitSlop={6}
          style={[styles.round, last === undefined && styles.disabled]}
          onPress={() => last && removeEvent(last.id)}>
          <Text style={styles.roundText}>−</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add event"
          hitSlop={6}
          style={[styles.round, styles.roundDark]}
          onPress={() => addEvent(date, filter ?? undefined)}>
          <Text style={[styles.roundText, styles.roundTextDark]}>+</Text>
        </Pressable>
      </View>
      <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
        {dayEvents.length === 0 && <Text style={styles.empty}>Nothing planned</Text>}
        {dayEvents.map((event) => (
          <View key={event.id} style={styles.row}>
            <View style={[styles.bar, { backgroundColor: CALENDARS[event.calendar] }]} />
            <Text numberOfLines={1} style={styles.rowTitle}>
              {event.title}
            </Text>
            <Text style={styles.rowTime}>
              {event.end > event.start
                ? `${formatMinutes(event.start)} – ${formatMinutes(event.end)}`
                : formatMinutes(event.start)}
            </Text>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff', paddingHorizontal: 12 },
  headerButton: { fontSize: 15, fontWeight: '600', color: '#111111', paddingHorizontal: 6 },
  weekday: { fontSize: 11, fontWeight: '600', color: '#8a8a8e' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#d8d8dc', marginTop: 6 },
  chipRow: { flexGrow: 0, marginHorizontal: -12 },
  chips: { columnGap: 6, paddingHorizontal: 12, paddingVertical: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 15,
    backgroundColor: '#f2f2f5',
  },
  chipActive: { backgroundColor: '#111111' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  chipText: { fontSize: 13, fontWeight: '600', color: '#3c3c43' },
  chipTextActive: { color: '#ffffff' },
  chipCount: { fontSize: 12, color: '#8a8a8e', fontVariant: ['tabular-nums'] },
  dayHeader: { flexDirection: 'row', alignItems: 'center', columnGap: 8, marginBottom: 6 },
  dayTitle: { flex: 1, fontSize: 17, fontWeight: '700', color: '#111111', textAlign: 'left' },
  round: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f2f2f5',
  },
  roundDark: { backgroundColor: '#111111' },
  roundText: { fontSize: 20, lineHeight: 22, fontWeight: '500', color: '#111111' },
  roundTextDark: { color: '#ffffff' },
  disabled: { opacity: 0.35 },
  list: { flex: 1 },
  listContent: { paddingBottom: 16 },
  empty: { fontSize: 14, color: '#8a8a8e', paddingVertical: 12, textAlign: 'left' },
  row: { flexDirection: 'row', alignItems: 'center', columnGap: 10, paddingVertical: 9 },
  bar: { width: 3.5, height: 20, borderRadius: 2 },
  rowTitle: { flex: 1, fontSize: 15, color: '#111111', textAlign: 'left' },
  rowTime: { fontSize: 13, color: '#8a8a8e', fontVariant: ['tabular-nums'] },
});
