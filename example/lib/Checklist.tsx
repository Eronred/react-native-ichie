import * as React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CALENDARS, CalendarEvent, formatRange } from './events';
import { addEvent, removeEvent, toggleEvent } from './store';

interface ChecklistProps {
  date: string;
  events: readonly CalendarEvent[];
}

/** The events of a day as a list to tick off. Long press removes one; the last row adds one. */
export function Checklist({ date, events }: ChecklistProps) {
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      {events.map((event) => {
        const color = CALENDARS[event.calendar];
        return (
          <Pressable
            key={event.id}
            accessibilityRole="checkbox"
            accessibilityLabel={event.title}
            accessibilityState={{ checked: event.done }}
            accessibilityHint="Long press to remove"
            style={styles.row}
            onPress={() => toggleEvent(event.id)}
            onLongPress={() => removeEvent(event.id)}>
            <View
              style={[
                styles.check,
                { borderColor: color },
                event.done && { backgroundColor: color },
              ]}
            />
            <View style={styles.text}>
              <Text style={[styles.title, event.done && styles.done]}>{event.title}</Text>
              <Text style={styles.time}>{formatRange(event)}</Text>
            </View>
          </Pressable>
        );
      })}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add task"
        style={styles.row}
        onPress={() => addEvent(date)}>
        <Text style={styles.plus}>+</Text>
        <Text style={styles.add}>Add task</Text>
      </Pressable>
      <Text style={styles.hint}>Tap to tick off, long-press to remove.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingBottom: 24 },
  row: { flexDirection: 'row', alignItems: 'center', columnGap: 14, paddingVertical: 10 },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 2.5 },
  text: { flex: 1 },
  title: { fontSize: 16, fontWeight: '600', color: '#111111', textAlign: 'left' },
  done: { textDecorationLine: 'line-through', opacity: 0.45 },
  time: { fontSize: 12, color: '#8a8a8e', marginTop: 2, textAlign: 'left' },
  plus: { width: 24, fontSize: 22, color: '#8a8a8e', textAlign: 'center' },
  add: { fontSize: 16, color: '#8a8a8e' },
  hint: { fontSize: 12, color: '#b0b0b4', textAlign: 'center', marginTop: 12 },
});
