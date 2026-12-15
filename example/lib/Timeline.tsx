import * as React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon } from './Icon';
import { CALENDARS, CalendarEvent, formatDuration, formatRange, formatTime } from './events';
import { removeEvent, toggleEvent } from './store';

export interface TimelineColors {
  text: string;
  muted: string;
}

export const LIGHT_TIMELINE: TimelineColors = { text: '#111111', muted: '#8a8a8e' };
export const DARK_TIMELINE: TimelineColors = { text: '#ffffff', muted: '#98989f' };

// A pill is at least a circle and grows with the length of the event.
const PILL = 56;
const POINTS_PER_MINUTE = 1.1;
const JOIN = 10;
const GAP = 84;
const TIME_COLUMN = 46;

interface TimelineProps {
  events: readonly CalendarEvent[];
  colors: TimelineColors;
}

/**
 * A day as a vertical timeline: a pill per event, sized by its length and joined to the
 * next. Ticking an event and removing it (long press) change the shared sample data.
 */
export function Timeline({ events, colors }: TimelineProps) {
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      {events.length === 0 && (
        <Text style={[styles.hint, { color: colors.muted }]}>Nothing planned. Add a task.</Text>
      )}
      {events.map((event, i) => {
        const next = events[i + 1];
        const minutes = event.end - event.start;
        const checked = event.done;
        const color = CALENDARS[event.calendar];
        const height = PILL + minutes * POINTS_PER_MINUTE;
        // The end time is only printed where the next event does not print it as its start.
        const showsEnd = minutes > 0 && next?.start !== event.end;
        const idle = next !== undefined && next.start > event.end;
        return (
          <React.Fragment key={event.id}>
            <View style={[styles.row, { height }]}>
              <View style={styles.times}>
                <Text
                  style={[
                    styles.time,
                    { color: colors.muted },
                    minutes === 0 && styles.timeCentered,
                  ]}>
                  {formatTime(event.start)}
                </Text>
                {showsEnd && (
                  <Text style={[styles.time, styles.timeEnd, { color: colors.muted }]}>
                    {formatTime(event.end)}
                  </Text>
                )}
              </View>
              <View style={[styles.pill, { backgroundColor: color }, checked && styles.dimmed]}>
                <Icon name={event.icon} fallback={event.glyph} size={26} color="#ffffff" />
              </View>
              <Pressable
                accessibilityHint="Long press to remove"
                style={styles.body}
                onLongPress={() => removeEvent(event.id)}>
                <Text style={[styles.range, { color: colors.muted }]}>
                  {formatRange(event)}
                  {event.repeats ? '  ↻' : ''}
                </Text>
                <Text style={[styles.title, { color: colors.text }, checked && styles.titleDone]}>
                  {event.title}
                </Text>
                {event.steps !== undefined && (
                  <Text style={[styles.steps, { color: colors.muted }]}>
                    ☑ {checked ? event.steps : 0}/{event.steps}
                  </Text>
                )}
              </Pressable>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={event.title}
                accessibilityState={{ checked }}
                hitSlop={12}
                style={[
                  styles.check,
                  { borderColor: color },
                  checked && { backgroundColor: color },
                ]}
                onPress={() => toggleEvent(event.id)}
              />
            </View>
            {next !== undefined && (
              <View style={[styles.row, { height: idle ? GAP : JOIN }]}>
                <View style={styles.times} />
                <View style={styles.joinColumn}>
                  <View
                    style={[
                      styles.join,
                      { backgroundColor: idle ? colors.muted : CALENDARS[next.calendar] },
                    ]}
                  />
                </View>
                {idle && (
                  <Text style={[styles.idle, { color: colors.muted }]}>
                    ᶻz {formatDuration(next.start - event.end)} free. What's next?
                  </Text>
                )}
              </View>
            )}
          </React.Fragment>
        );
      })}
      {events.length > 0 && (
        <Text style={[styles.hint, { color: colors.muted }]}>Long-press a task to remove it.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingTop: 8, paddingBottom: 120, paddingHorizontal: 16 },
  row: { flexDirection: 'row' },
  times: { width: TIME_COLUMN, justifyContent: 'space-between' },
  time: { fontSize: 12, fontVariant: ['tabular-nums'], textAlign: 'left', marginTop: -2 },
  timeCentered: { marginTop: PILL / 2 - 8 },
  timeEnd: { marginBottom: -6 },
  pill: { width: PILL, borderRadius: PILL / 2, alignItems: 'center', justifyContent: 'center' },
  dimmed: { opacity: 0.45 },
  joinColumn: { width: PILL, alignItems: 'center' },
  join: { width: 3, flex: 1, opacity: 0.7 },
  body: { flex: 1, paddingStart: 14, justifyContent: 'center' },
  range: { fontSize: 13, textAlign: 'left' },
  title: { fontSize: 18, fontWeight: '700', marginTop: 2, textAlign: 'left' },
  titleDone: { textDecorationLine: 'line-through', opacity: 0.5 },
  steps: { fontSize: 13, marginTop: 4, textAlign: 'left' },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2.5, alignSelf: 'center' },
  hint: { fontSize: 12, textAlign: 'center', marginTop: 24 },
  idle: { flex: 1, paddingStart: 14, fontSize: 14, alignSelf: 'center', textAlign: 'left' },
});
