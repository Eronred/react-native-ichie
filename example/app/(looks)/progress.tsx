import { Stack } from 'expo-router';
import * as React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Calendar, formatDate } from 'react-native-ichie';
import type { CalendarTheme, DayData } from 'react-native-ichie';

import { Checklist } from '../../lib/Checklist';
import { TODAY } from '../../lib/data';
import type { CalendarEvent } from '../../lib/events';
import { eventsOn, progressOf, useDayMarks, useEventsByDate } from '../../lib/store';
import { Screen } from '../../lib/ui';

const GREEN = '#6dd67a';

const theme: CalendarTheme = {
  day: {
    shape: 'circle',
    inset: 5,
    backgroundColor: '#ffffff',
    borderColor: '#e2e2e2',
    borderWidth: 1.5,
    fillColor: GREEN,
    fontSize: 15,
    textColor: '#111111',
  },
  variants: { tracked: { borderColor: '#111111' } },
  today: { borderColor: '#111111' },
  selected: { ringColor: '#111111', ringWidth: 1.5, ringGap: 2.5 },
};

// Each day fills up with the share of its tasks that are done.
const filled = (events: readonly CalendarEvent[]): DayData => ({
  variant: 'tracked',
  fill: progressOf(events),
});

export default function ProgressScreen() {
  const [date, setDate] = React.useState(TODAY);
  const selection = React.useMemo(() => [date], [date]);
  const byDate = useEventsByDate();
  const days = useDayMarks(byDate, filled);
  const events = eventsOn(byDate, date);
  const percent = Math.round(progressOf(events) * 100);
  return (
    <Screen style={styles.screen}>
      <Stack.Screen options={{ title: 'Progress', headerShadowVisible: false }} />
      <Calendar
        mode="week"
        date={TODAY}
        today={TODAY}
        locale="en-US"
        header
        swipeable
        selectionMode="single"
        selection={selection}
        onSelectionChange={(s) => s.length > 0 && setDate(s[0])}
        days={days}
        theme={theme}
        renderWeekday={({ label, isToday }) => (
          <Text style={[styles.weekday, isToday && styles.weekdayToday]}>
            {isToday ? 'Today' : label}
          </Text>
        )}
      />
      <View style={styles.summary}>
        <Text style={styles.caption}>
          {formatDate(date, 'en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </Text>
        <View style={styles.bar}>
          <View style={[styles.barFill, { width: `${percent}%` }]} />
        </View>
      </View>
      <Checklist date={date} events={events} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff', paddingHorizontal: 16, paddingTop: 12 },
  weekday: { fontSize: 13, color: '#a0a0a0' },
  weekdayToday: { color: '#111111', fontWeight: '600' },
  summary: { marginTop: 24, marginBottom: 16, alignItems: 'center' },
  caption: { fontSize: 15, color: '#8a8a8e' },
  bar: {
    alignSelf: 'stretch',
    height: 10,
    borderRadius: 5,
    backgroundColor: '#eeeeee',
    marginTop: 16,
    overflow: 'hidden',
  },
  barFill: { height: 10, backgroundColor: GREEN },
});
