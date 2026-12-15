import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DayPager, ExpandableCalendar, formatDate, formatMonth } from 'react-native-ichie';
import type { CalendarTheme } from 'react-native-ichie';

import { Icon } from '../../lib/Icon';
import { TODAY } from '../../lib/data';
import { CalendarEvent, formatDuration, formatRange } from '../../lib/events';
import { addEvent, eventsOn, removeEvent, toggleEvent, useEventsByDate } from '../../lib/store';
import { Screen } from '../../lib/ui';

const BLACK = '#000000';
const CARD = '#1f1f21';
const ACCENT = '#e8553d';
const MUTED = '#8e8e93';
const INK_ON_ACCENT = '#4a1309';

// "Now" is fixed so the page is stable: 10:37, in minutes from midnight.
const NOW = 637;
const DAY_END = 1260;
// A block is at least this tall and grows with the length of its event.
const BLOCK_MIN = 76;
const POINTS_PER_MINUTE = 1.2;

// The strip is drawn natively: the weekday is the caption of each cell, "TODAY" a badge.
const theme: CalendarTheme = {
  day: {
    shape: 'roundedRect',
    cornerRadius: 10,
    inset: 4,
    showWeekday: true,
    captionTransform: 'uppercase',
    captionColor: MUTED,
    captionFontSize: 12,
    textColor: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    badgeColor: '#f2f2f2',
    badgeTextColor: INK_ON_ACCENT,
  },
  weekend: { textColor: '#ffffff' },
  outside: { opacity: 0.35 },
  // An outline, so the selected day keeps its own colors when it is today.
  selected: { borderColor: '#636366', borderWidth: 1.5 },
  today: {
    backgroundColor: ACCENT,
    borderWidth: 0,
    textColor: INK_ON_ACCENT,
    captionColor: INK_ON_ACCENT,
  },
};
const DAYS = { [TODAY]: { badge: 'TODAY' } };

interface BlockProps {
  event: CalendarEvent;
  /** Where "now" falls inside the block, 0–1, when it does. */
  now: number | null;
  /** The event is still ahead: its bar is filled. */
  ahead: boolean;
}

/** One event: a bar that fills with what is left of it, and its card. */
function Block({ event, now, ahead }: BlockProps) {
  const height = BLOCK_MIN + (event.end - event.start) * POINTS_PER_MINUTE;
  const fillTop = now !== null ? height * now : ahead ? BAR : height;
  return (
    <View style={[styles.block, { height }]}>
      <View style={styles.bar}>
        <View style={styles.barHead}>
          <Icon name={event.icon} fallback={event.glyph} size={16} color={ACCENT} />
        </View>
        <View style={[styles.barFill, { top: fillTop }]} />
      </View>
      <Pressable
        accessibilityHint="Long press to remove"
        style={styles.card}
        onLongPress={() => removeEvent(event.id)}>
        <View style={styles.cardText}>
          <Text style={[styles.cardTitle, event.done && styles.cardTitleDone]}>{event.title}</Text>
          <Text style={styles.cardTime}>{formatRange(event)}</Text>
        </View>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={event.title}
          accessibilityState={{ checked: event.done }}
          hitSlop={12}
          style={[styles.check, event.done && styles.checkOn]}
          onPress={() => toggleEvent(event.id)}
        />
      </Pressable>
      {now !== null && (
        <View style={[styles.now, { top: fillTop }]}>
          <Text style={styles.nowLabel}>10:37 AM</Text>
          <View style={styles.nowLine} />
        </View>
      )}
    </View>
  );
}

interface DayTimelineProps {
  date: string;
  events: readonly CalendarEvent[];
}

/** The events of one day along a rail that runs from morning to night. */
function DayTimeline({ date, events }: DayTimelineProps) {
  const isToday = date === TODAY;
  return (
    <ScrollView contentContainerStyle={styles.timeline} showsVerticalScrollIndicator={false}>
      <View style={styles.rail} />
      <View style={styles.railIcon}>
        <Icon name="sun.max.fill" fallback="☀" size={14} color={MUTED} />
      </View>
      {events.map((event) => {
        const running = isToday && event.start <= NOW && NOW < event.end;
        return (
          <Block
            key={event.id}
            event={event}
            now={running ? (NOW - event.start) / (event.end - event.start) : null}
            ahead={date > TODAY || (isToday && event.start > NOW)}
          />
        );
      })}
      <View style={styles.footer}>
        <Text style={styles.remaining}>
          {isToday
            ? `End of day: ${formatDuration(DAY_END - NOW)}`
            : formatDate(date, 'en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </Text>
        <View style={styles.divider} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Create event"
          style={styles.create}
          onPress={() => addEvent(date)}>
          <Icon name="plus.square.fill" fallback="+" size={18} color="#c7c7cc" />
          <Text style={styles.createText}>Create event</Text>
        </Pressable>
      </View>
      <View style={styles.railIcon}>
        <Icon name="moon.fill" fallback="☾" size={14} color={MUTED} />
      </View>
    </ScrollView>
  );
}

export default function DayScreen() {
  const [date, setDate] = React.useState(TODAY);
  const selection = React.useMemo(() => [date], [date]);
  const byDate = useEventsByDate();
  const renderPage = React.useCallback(
    (day: string) => <DayTimeline date={day} events={eventsOn(byDate, day)} />,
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
        }}
      />
      <ExpandableCalendar
        // The strip and the pager below share one date: each follows the other.
        date={date}
        today={TODAY}
        firstDay={0}
        locale="en-US"
        showWeekdays={false}
        selectionMode="single"
        selection={selection}
        onSelectionChange={(s) => s.length > 0 && setDate(s[0])}
        header={({ month }) => (
          <View style={styles.titleRow}>
            <Text accessibilityRole="header" style={styles.title}>
              {formatMonth(month, 'en-US', { month: 'short', year: 'numeric' })}
            </Text>
            <Icon name="gearshape.fill" fallback="⚙" size={24} color="#ffffff" />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add event"
              hitSlop={10}
              onPress={() => addEvent(date)}>
              <Icon name="plus" fallback="+" size={24} color="#ffffff" />
            </Pressable>
          </View>
        )}
        cellHeight={88}
        theme={theme}
        days={DAYS}
        renderKnob={(open) => <Text style={styles.chevron}>{open ? '⌃' : '⌄'}</Text>}
      />
      {/* Swiping the day sideways moves to the next one. */}
      <DayPager date={date} onDateChange={setDate} renderPage={renderPage} />
    </Screen>
  );
}

const GUTTER = 44;
const BAR = 44;

const styles = StyleSheet.create({
  screen: { backgroundColor: BLACK, paddingHorizontal: 14 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 18,
    marginBottom: 16,
    paddingHorizontal: 6,
  },
  title: {
    flex: 1,
    fontSize: 34,
    fontWeight: '700',
    color: '#ffffff',
    fontFamily: 'Georgia-Bold',
    textAlign: 'left',
  },
  chevron: { fontSize: 18, color: '#ffffff' },

  timeline: { paddingTop: 6, paddingBottom: 120, paddingStart: GUTTER },
  rail: {
    position: 'absolute',
    start: GUTTER + BAR / 2 - 2,
    top: 14,
    bottom: 14,
    width: 4,
    backgroundColor: '#2c2c2e',
  },
  railIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: CARD,
    alignItems: 'center',
    justifyContent: 'center',
    marginStart: (BAR - 28) / 2,
  },
  block: { flexDirection: 'row', columnGap: 14, marginTop: 10 },
  bar: { width: BAR, borderRadius: 8, backgroundColor: CARD, overflow: 'hidden' },
  barHead: { height: 44, alignItems: 'center', justifyContent: 'center' },
  barFill: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: ACCENT },
  card: { flex: 1, flexDirection: 'row', backgroundColor: CARD, borderRadius: 10, padding: 18 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 21, fontWeight: '700', color: '#ffffff', textAlign: 'left' },
  cardTitleDone: { textDecorationLine: 'line-through', opacity: 0.5 },
  cardTime: { fontSize: 16, color: MUTED, marginTop: 4, textAlign: 'left' },
  check: {
    width: 24,
    height: 24,
    borderRadius: 5,
    borderWidth: 2.5,
    borderColor: ACCENT,
    marginTop: 4,
  },
  checkOn: { backgroundColor: ACCENT },
  now: { position: 'absolute', start: -GUTTER, end: 0, flexDirection: 'row', alignItems: 'center' },
  nowLabel: { width: GUTTER, fontSize: 8.5, fontWeight: '600', color: '#ff453a', marginTop: -10 },
  nowLine: { flex: 1, height: 1, backgroundColor: '#ff453a' },
  footer: { paddingStart: BAR + 14, paddingTop: 18, paddingBottom: 18 },
  remaining: { fontSize: 16, color: MUTED, paddingStart: 18, textAlign: 'left' },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#2c2c2e',
    marginStart: -(BAR + 14 + GUTTER),
    marginTop: 34,
  },
  create: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 10,
    alignSelf: 'flex-start',
    backgroundColor: CARD,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginTop: -20,
  },
  createText: { fontSize: 16, color: '#c7c7cc' },
});
