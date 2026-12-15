import * as React from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Calendar, periodMarks } from 'react-native-ichie';
import type { CalendarTheme, RenderDayInfo } from 'react-native-ichie';

import { MONTH, TODAY } from '../../lib/data';
import { Status } from '../../lib/ui';

// Only these days are React views; the native grid draws every other day and takes
// the presses for all of them.
const PARTY_DAYS: Record<string, string> = {
  '2026-07-04': '🎆',
  '2026-07-17': '🎂',
  '2026-07-25': '🎉',
};
function renderParty(info: RenderDayInfo) {
  const emoji = PARTY_DAYS[info.date];
  if (!emoji) return null;
  return (
    <View style={[styles.party, info.selection !== 'none' && styles.partySelected]}>
      <Text style={styles.partyEmoji}>{emoji}</Text>
      <Text style={styles.partyDay}>{info.day}</Text>
    </View>
  );
}

// One period per range; where two overlap, each keeps its own row.
const TRIPS = periodMarks([
  { start: '2026-07-06', end: '2026-07-10', color: '#ffd9b8' },
  { start: '2026-07-20', end: '2026-07-20', color: '#cfe8ff' },
  { start: '2026-07-22', end: '2026-07-29', color: '#d6f2d0' },
]);
const PROJECTS = periodMarks([
  { start: '2026-07-01', end: '2026-07-09', color: '#ee8a82' },
  { start: '2026-07-07', end: '2026-07-16', color: '#6b9bd1' },
  { start: '2026-07-14', end: '2026-07-24', color: '#7db55f' },
]);

const bars: CalendarTheme = { day: { periodHeight: 4 } };

export default function PeriodsScreen() {
  const [loading, setLoading] = React.useState(false);
  const [pressed, setPressed] = React.useState('Nothing pressed yet');
  const [custom, setCustom] = React.useState('Nothing pressed yet');
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.screen}
      contentContainerStyle={styles.content}>
      <Text style={styles.title}>Periods</Text>
      <Calendar month={MONTH} today={TODAY} locale="en-US" days={TRIPS} cellHeight={44} />

      <Text style={styles.title}>Overlapping periods, week numbers</Text>
      <Calendar
        month={MONTH}
        today={TODAY}
        locale="en-US"
        header={{ loading }}
        swipeable
        showWeekNumbers
        days={PROJECTS}
        theme={bars}
        cellHeight={58}
      />
      <View style={styles.row}>
        <Text style={styles.label}>Loading indicator</Text>
        <Switch accessibilityLabel="Loading indicator" value={loading} onValueChange={setLoading} />
      </View>

      <Text style={styles.title}>Custom cells over the native grid</Text>
      <Calendar
        month={MONTH}
        today={TODAY}
        locale="en-US"
        selectionMode="single"
        renderDay={renderParty}
        onDayPress={(day) => setCustom(`Pressed ${day.date}`)}
        cellHeight={48}
      />
      <Status testID="custom-pressed">{custom}</Status>

      <Text style={styles.title}>Out of range, still pressable</Text>
      <Calendar
        month={MONTH}
        today={TODAY}
        locale="en-US"
        minDate="2026-07-10"
        maxDate="2026-07-24"
        allowSelectionOutOfRange
        selectionMode="single"
        onDayPress={(day) =>
          setPressed(`Pressed ${day.date}${day.isDisabled ? ' (out of range)' : ''}`)
        }
        cellHeight={44}
      />
      <Status testID="range-pressed">{pressed}</Status>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  party: {
    flex: 1,
    margin: 2,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff3c4',
  },
  partySelected: { backgroundColor: '#111111' },
  partyEmoji: { fontSize: 16 },
  partyDay: { fontSize: 10, fontWeight: '700', color: '#8a6d00' },
  screen: { flex: 1, backgroundColor: '#ffffff' },
  content: { paddingHorizontal: 16, paddingBottom: 120 },
  title: { fontSize: 13, fontWeight: '700', color: '#6e6e73', marginTop: 24, marginBottom: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  label: { fontSize: 15, color: '#111111' },
});
