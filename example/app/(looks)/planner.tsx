import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DayPager, ExpandableCalendar, formatMonth } from 'react-native-ichie';
import type { CalendarTheme, DayData, ExpandableCalendarRef } from 'react-native-ichie';

import { Icon } from '../../lib/Icon';
import { DARK_TIMELINE, Timeline } from '../../lib/Timeline';
import { TODAY } from '../../lib/data';
import { CALENDARS, CalendarEvent } from '../../lib/events';
import { addEvent, eventsOn, useDayMarks, useEventsByDate } from '../../lib/store';
import { Screen } from '../../lib/ui';

const BACKGROUND = '#1c1c1e';
const SHEET = '#2a2a2c';
const ACCENT = CALENDARS['Daily life'];
const GUTTER = 12;

const theme: CalendarTheme = {
  day: {
    shape: 'circle',
    inset: 9,
    textColor: '#ffffff',
    fontSize: 19,
    fontWeight: '700',
    // A cluster of overlapping dots under the number, below the selection circle.
    dotSize: 11,
    dotSpacing: -4,
    dotOffset: -15,
  },
  weekend: { textColor: '#ffffff' },
  outside: { opacity: 0.3 },
  today: { textColor: ACCENT },
  selected: { backgroundColor: ACCENT, textColor: '#ffffff' },
};

// One dot per event, in the colour of its calendar.
const dots = (events: readonly CalendarEvent[]): DayData => ({
  dots: events.slice(0, 4).map((e) => CALENDARS[e.calendar]),
});

const SHORTCUTS = [
  { label: 'Focus', icon: 'snowflake', glyph: '❄', color: CALENDARS.Work, ring: true },
  { label: 'Call Alex', icon: 'phone.fill', glyph: '☎', color: CALENDARS.Home, ring: false },
  {
    label: "Max's\nbirthday",
    icon: 'birthday.cake.fill',
    glyph: '🎂',
    color: ACCENT,
    ring: false,
  },
] as const;

function Shortcuts() {
  return (
    <View style={styles.shortcuts}>
      {SHORTCUTS.map((s) => (
        <React.Fragment key={s.label}>
          <View style={styles.shortcut}>
            <View style={[styles.shortcutIcon, s.ring && styles.shortcutRing]}>
              <Icon name={s.icon} fallback={s.glyph} size={26} color={s.color} />
            </View>
            <Text style={styles.shortcutLabel}>{s.label}</Text>
          </View>
          {s.ring && <View style={styles.shortcutDivider} />}
        </React.Fragment>
      ))}
    </View>
  );
}

export default function PlannerScreen() {
  const ref = React.useRef<ExpandableCalendarRef>(null);
  const [date, setDate] = React.useState(TODAY);
  const [expanded, setExpanded] = React.useState(false);
  const selection = React.useMemo(() => [date], [date]);
  const byDate = useEventsByDate();
  const days = useDayMarks(byDate, dots);
  // Stable between renders, so the pager re-renders a page only when the events change.
  const renderPage = React.useCallback(
    (day: string) => <Timeline events={eventsOn(byDate, day)} colors={DARK_TIMELINE} />,
    [byDate]
  );

  return (
    <Screen transparentHeader style={styles.screen} extendsUnderTabBar>
      <StatusBar style="light" />
      <Stack.Screen
        options={{
          title: '',
          headerTransparent: true,
          headerTintColor: '#ffffff',
          headerShadowVisible: false,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Today"
              hitSlop={8}
              onPress={() => {
                setDate(TODAY);
                ref.current?.goTo(TODAY);
              }}>
              <Text style={styles.headerButton}>Today</Text>
            </Pressable>
          ),
        }}
      />
      {/* Outside the scrolling timeline, so pulling the knob moves only the calendar. */}
      <View style={styles.calendar}>
        <ExpandableCalendar
          ref={ref}
          // The calendar and the pager below share one date: each follows the other.
          date={date}
          today={TODAY}
          locale="en-US"
          selectionMode="single"
          selection={selection}
          onSelectionChange={(s) => s.length > 0 && setDate(s[0])}
          onExpandedChange={setExpanded}
          header={({ month }) => (
            <Text accessibilityRole="header" style={styles.title}>
              {formatMonth(month, 'en-US', { month: 'long' })}{' '}
              <Text style={styles.titleYear}>{month.slice(0, 4)}</Text>
            </Text>
          )}
          weekdayStyle={styles.weekday}
          days={days}
          theme={theme}
          cellHeight={74}
          // The knob is the top edge of the sheet below.
          renderKnob={() => (
            <View style={styles.sheetTop}>
              <View style={styles.knob} />
            </View>
          )}
        />
      </View>
      <View style={styles.sheet}>
        <View style={styles.sheetHeader}>
          <Shortcuts />
          <Text testID="planner-state" style={styles.state}>
            {expanded ? 'Month' : 'Week'} · {date}
          </Text>
        </View>
        {/* Swiping the timeline sideways changes the day. */}
        <DayPager date={date} onDateChange={setDate} renderPage={renderPage} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add task"
          style={styles.fab}
          onPress={() => addEvent(date)}>
          <Icon name="plus" fallback="+" size={26} color="#ffffff" />
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: BACKGROUND },
  headerButton: { fontSize: 15, fontWeight: '600', color: ACCENT, paddingHorizontal: 6 },
  calendar: { paddingHorizontal: GUTTER },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 10,
    paddingStart: 8,
    textAlign: 'left',
  },
  titleYear: { color: ACCENT },
  weekday: { fontSize: 14, color: '#aeaeb2' },
  sheetTop: {
    alignSelf: 'stretch',
    marginHorizontal: -GUTTER,
    height: 28,
    backgroundColor: SHEET,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  knob: { width: 40, height: 5, borderRadius: 3, backgroundColor: '#636366' },
  sheet: { flex: 1, backgroundColor: SHEET },
  sheetHeader: { paddingHorizontal: 16 },
  shortcuts: { flexDirection: 'row', alignItems: 'flex-start', columnGap: 18, marginBottom: 6 },
  shortcut: { alignItems: 'center', width: 76 },
  shortcutIcon: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#3a3a3c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutRing: {
    backgroundColor: 'transparent',
    borderWidth: 4,
    borderColor: '#3a3a3c',
    borderTopColor: CALENDARS.Work,
  },
  shortcutLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
    marginTop: 8,
  },
  shortcutDivider: { width: 1, height: 62, backgroundColor: '#3a3a3c' },
  state: { fontSize: 11, color: '#6e6e73', marginTop: 4, marginBottom: 6, textAlign: 'left' },
  fab: {
    position: 'absolute',
    end: 20,
    bottom: 104,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
