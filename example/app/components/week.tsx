import { Stack, useFocusEffect, useRouter } from 'expo-router';
import * as React from 'react';
import { Appearance, I18nManager, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Calendar,
  CalendarThemeProvider,
  TimelineList,
  addDays,
  animateNextLayout,
  formatMonth,
  weekNumberOf,
} from 'react-native-ichie';
import type { AllDayEvent, CalendarTheme, DayData } from 'react-native-ichie';

import { CalendarDock } from '../../lib/CalendarDock';
import { TODAY } from '../../lib/data';
import { CALENDARS, CalendarEvent } from '../../lib/events';
import { useDayMarks, useEventsByDate, useTimelineEdits, useTimelineEvents } from '../../lib/store';

// "Now" is fixed so the page is stable: 10:37.
const NOW = 637;
const CORAL = '#e5645a';
const SURFACE = '#191919';

/** The views of the page: days side by side, or the month. */
const VIEWS = [
  { key: '1', label: '1 day', short: '1 day', days: 1, icon: 'rectangle' },
  { key: '2', label: '2 days', short: '2 days', days: 2, icon: 'rectangle.split.2x1' },
  { key: '3', label: '3 days', short: '3 days', days: 3, icon: 'rectangle.split.3x1' },
  { key: '7', label: '7 days', short: 'Week', days: 7, icon: 'calendar.day.timeline.left' },
  { key: 'month', label: 'Month', short: 'Month', days: 0, icon: 'square.grid.3x3' },
] as const;
// The menu lists them the other way round: the month on top, one day by the button.
const MENU = [...VIEWS].reverse().map((v) => ({ key: v.key, label: v.short, icon: v.icon }));
// iOS has the menu; elsewhere the views are a row of segments under the title.
const HAS_DOCK = Platform.OS === 'ios';
type ViewKey = (typeof VIEWS)[number]['key'];

const PALETTE = {
  surface: SURFACE,
  line: '#2c2c2c',
  accent: CORAL,
  onAccent: '#ffffff',
  now: CORAL,
};

const ALL_DAY: readonly AllDayEvent[] = [
  { id: 'release', title: 'Release day', color: CALENDARS.Work, start: TODAY },
  {
    id: 'trip',
    title: 'Trip to Chicago',
    color: CALENDARS.Home,
    start: addDays(TODAY, 1),
    end: addDays(TODAY, 3),
  },
  {
    id: 'break',
    title: 'School break',
    color: CALENDARS.School,
    start: addDays(TODAY, -2),
    end: addDays(TODAY, 9),
  },
];

// A month cell lists what is special about the day, each in its calendar's color.
const listed = (events: readonly CalendarEvent[]): DayData | undefined => {
  const lines = events
    .filter((e) => !e.repeats)
    .map((e) => ({ text: e.title, color: CALENDARS[e.calendar] }));
  return lines.length > 0 ? { lines } : undefined;
};

const monthTheme: CalendarTheme = {
  day: {
    shape: 'roundedRect',
    cornerRadius: 8,
    inset: 2,
    labelAlign: 'topLeft',
    fontSize: 15,
    fontWeight: '600',
    lineFontSize: 9,
    maxLines: 3,
  },
  outside: { opacity: 0.4 },
  today: { backgroundColor: CORAL, textColor: '#ffffff', lineColor: '#ffffff' },
};

export default function WeekScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const events = useTimelineEvents();
  const marks = useDayMarks(useEventsByDate(), listed);
  const edits = useTimelineEdits();
  const [view, setView] = React.useState<ViewKey>('3');
  const [date, setDate] = React.useState(TODAY);
  // The view the calendar button goes back to from the month.
  const [lastDays, setLastDays] = React.useState<ViewKey>('3');
  const days = VIEWS.find((v) => v.key === view)?.days ?? 0;

  // The page is dark whatever the device is set to, and so are the menus the system
  // draws over it. The other pages get the device's setting back.
  useFocusEffect(
    React.useCallback(() => {
      Appearance.setColorScheme('dark');
      return () => Appearance.setColorScheme('unspecified');
    }, [])
  );

  const show = (next: ViewKey, on = date) => {
    // The columns glide to their new width; a view that appears fades in.
    animateNextLayout();
    setView(next);
    if (next !== 'month') setLastDays(next);
    setDate(on);
  };

  return (
    <CalendarThemeProvider scheme="dark" darkPalette={PALETTE}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.screen, { paddingTop: insets.top + 4 }]}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={10}
            style={styles.back}
            onPress={() => router.back()}>
            <Text style={styles.backText}>{I18nManager.isRTL ? '›' : '‹'}</Text>
          </Pressable>
          <Text accessibilityRole="header" style={styles.month}>
            {formatMonth(date.slice(0, 7), 'en-US', { month: 'long' })}
          </Text>
          {days > 0 && <Text style={styles.week}>Week {weekNumberOf(date)}</Text>}
          <View style={styles.spacer} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Today"
            style={[styles.today, date === TODAY && styles.todayOn]}
            onPress={() => show(view, TODAY)}>
            <Text style={styles.todayText}>{Number(TODAY.slice(8))}</Text>
          </Pressable>
        </View>
        {!HAS_DOCK && (
          <View style={styles.segments} accessibilityRole="tablist">
            {VIEWS.map((v) => (
              <Pressable
                key={v.key}
                testID={`week-days-${v.key}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: v.key === view }}
                accessibilityLabel={v.label}
                style={[styles.segment, v.key === view && styles.segmentOn]}
                onPress={() => show(v.key)}>
                <Text style={[styles.segmentText, v.key === view && styles.segmentTextOn]}>
                  {v.short}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
        <Text testID="week-edit" style={styles.status}>
          {edits.last}
        </Text>
        {days > 0 ? (
          <TimelineList
            // A page of other days is another pager: it starts again, and fades in.
            key={days}
            days={days}
            date={date}
            onDateChange={setDate}
            events={events}
            allDayEvents={ALL_DAY}
            today={TODAY}
            now={NOW}
            locale="en-US"
            startHour={6}
            endHour={22}
            initialHour={7}
            eventAppearance="tinted"
            showDays
            gutterLabel="GMT-5"
            onEventChange={edits.onEventChange}
            onEventCreate={edits.onEventCreate}
            contentContainerStyle={styles.timeline}
          />
        ) : (
          <Calendar
            month={date.slice(0, 7)}
            onMonthChange={(month) => setDate(`${month}-01`)}
            today={TODAY}
            locale="en-US"
            swipeable
            header={() => null}
            showWeekNumbers
            days={marks}
            theme={monthTheme}
            cellHeight={92}
            fixedWeeks
            onDayPress={(day) => show('1', day.date)}
            style={styles.calendar}
          />
        )}
        <CalendarDock
          views={MENU}
          view={view}
          onViewChange={(next) => show(next)}
          onToday={() => show(view, TODAY)}
          onMonth={() => show(view === 'month' ? lastDays : 'month')}
          onCreate={() => {
            const start = Math.ceil(NOW / 30) * 30;
            edits.onEventCreate({ date, start, end: start + 60 });
          }}
          bottomInset={Math.max(insets.bottom, 12)}
        />
      </View>
    </CalendarThemeProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SURFACE },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    columnGap: 8,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  back: { alignSelf: 'center', paddingEnd: 4 },
  backText: { fontSize: 32, lineHeight: 34, color: '#f5f5f7' },
  month: { fontSize: 30, fontWeight: '700', color: '#f5f5f7' },
  week: { fontSize: 15, fontWeight: '500', color: '#98989f' },
  spacer: { flex: 1 },
  today: {
    alignSelf: 'center',
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2c2c2e',
  },
  todayOn: { backgroundColor: CORAL },
  todayText: { fontSize: 16, fontWeight: '700', color: '#ffffff', fontVariant: ['tabular-nums'] },
  segments: {
    flexDirection: 'row',
    alignSelf: 'center',
    padding: 2,
    marginBottom: 8,
    borderRadius: 10,
    backgroundColor: '#2c2c2e',
  },
  segment: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  segmentOn: { backgroundColor: '#48484a' },
  segmentText: { fontSize: 13, fontWeight: '600', color: '#98989f' },
  segmentTextOn: { color: '#ffffff' },
  status: { fontSize: 12, color: '#6c6c70', textAlign: 'center', marginBottom: 8 },
  timeline: { paddingBottom: 120 },
  calendar: { paddingHorizontal: 4 },
});
