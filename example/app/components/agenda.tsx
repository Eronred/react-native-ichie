import * as React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Agenda } from 'react-native-ichie';

import { TODAY } from '../../lib/data';
import { CALENDARS, CalendarEvent, formatRange } from '../../lib/events';
import { removeEvent, toggleEvent, useEventsByDate } from '../../lib/store';
import { Screen, Status } from '../../lib/ui';

const ROW_HEIGHT = 58;

function Row({ event }: { event: CalendarEvent }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={event.title}
      accessibilityState={{ checked: event.done }}
      style={styles.row}
      onPress={() => toggleEvent(event.id)}
      onLongPress={() => removeEvent(event.id)}>
      <View style={[styles.bar, { backgroundColor: CALENDARS[event.calendar] }]} />
      <View style={styles.text}>
        <Text style={[styles.title, event.done && styles.done]}>{event.title}</Text>
        <Text style={styles.time}>{formatRange(event)}</Text>
      </View>
    </Pressable>
  );
}

const renderItem = (event: CalendarEvent) => <Row event={event} />;
const keyOf = (event: CalendarEvent) => event.id;

export default function AgendaScreen() {
  const [date, setDate] = React.useState(TODAY);
  const byDate = useEventsByDate();
  const items = React.useMemo(() => Object.fromEntries(byDate), [byDate]);
  return (
    <Screen style={styles.screen} extendsUnderTabBar>
      <Status testID="agenda-date">Day at the top · {date}</Status>
      {/* One component: the calendar and the list share a date through a provider. */}
      <Agenda
        items={items}
        date={date}
        onDateChange={setDate}
        locale="en-US"
        renderItem={renderItem}
        keyExtractor={keyOf}
        itemHeight={ROW_HEIGHT}
        calendarProps={{ today: TODAY, cellHeight: 44 }}
        calendarStyle={styles.calendar}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#ffffff' },
  calendar: { paddingHorizontal: 16 },
  row: {
    flexDirection: 'row',
    height: ROW_HEIGHT,
    paddingHorizontal: 16,
    paddingVertical: 8,
    columnGap: 12,
  },
  bar: { width: 4, borderRadius: 2 },
  text: { flex: 1 },
  title: { fontSize: 16, fontWeight: '600', color: '#111111', textAlign: 'left' },
  done: { textDecorationLine: 'line-through', opacity: 0.45 },
  time: { fontSize: 12, color: '#8a8a8e', marginTop: 2, textAlign: 'left' },
});
