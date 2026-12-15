import * as React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Calendar,
  CalendarProvider,
  TimelineList,
  useCalendarContext,
} from 'react-native-ichie';

import { TODAY } from '../../lib/data';
import { addEvent, useTimelineEdits, useTimelineEvents } from '../../lib/store';
import { Screen, Status } from '../../lib/ui';

// "Now" is fixed so the page is stable: 10:37.
const NOW = 637;

function SharedDate() {
  const context = useCalendarContext();
  return <Status testID="timeline-date">Shared date · {context?.date}</Status>;
}

export default function TimelineScreen() {
  const events = useTimelineEvents();
  const edits = useTimelineEdits();

  return (
    <Screen style={styles.screen} extendsUnderTabBar>
      {/* Nothing is wired by hand: the week strip and the timeline find the provider. */}
      <CalendarProvider defaultDate={TODAY}>
        <View style={styles.calendar}>
          <SharedDate />
          <Status testID="timeline-edit">{edits.last}</Status>
          <Calendar mode="week" today={TODAY} locale="en-US" header swipeable cellHeight={44} />
        </View>
        <TimelineList
          events={events}
          today={TODAY}
          now={NOW}
          startHour={6}
          endHour={22}
          initialHour={7}
          onEventChange={edits.onEventChange}
          onEventCreate={edits.onEventCreate}
          contentContainerStyle={styles.timeline}
        />
        <AddOnPress />
      </CalendarProvider>
    </Screen>
  );
}

/** Floating "+" that adds an event to the shared date. */
function AddOnPress() {
  const context = useCalendarContext();
  return (
    <View style={styles.fabArea} pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add event"
        style={styles.fab}
        onPress={() => context && addEvent(context.date, 'Work')}>
        <Text style={styles.fabText}>+ Add event</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#ffffff' },
  calendar: { paddingHorizontal: 16, paddingBottom: 8 },
  timeline: { paddingBottom: 120 },
  fab: { backgroundColor: '#111111', borderRadius: 22, paddingVertical: 12, paddingHorizontal: 20 },
  fabText: { fontSize: 15, fontWeight: '700', color: '#ffffff' },
  fabArea: { position: 'absolute', left: 0, right: 0, bottom: 96, alignItems: 'center' },
});
