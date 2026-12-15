import * as React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DatePicker,
  DatePickerModal,
  dateInTimeZone,
  expandRecurrence,
} from 'react-native-ichie';
import type { DateRange } from 'react-native-ichie';

import { TODAY } from '../../lib/data';
import { Page, Status } from '../../lib/ui';

// Every 2 weeks on Monday and Thursday, from today on: the next 5 dates.
const RECURRENCE = expandRecurrence(
  TODAY,
  { frequency: 'weekly', interval: 2, weekdays: [1, 4], count: 5 },
  TODAY,
  '2026-12-31'
);

// One instant, two dates: 02:30 UTC is the morning in Tokyo and the evening before in Los Angeles.
const INSTANT = Date.UTC(2026, 6, 17, 2, 30);
const ZONES = ['Asia/Tokyo', 'America/Los_Angeles']
  .map((zone) => `${zone} ${dateInTimeZone(INSTANT, zone)}`)
  .join('\n');

const CALENDAR = { today: TODAY, cellHeight: 44 };

export default function PickerScreen() {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = React.useState<'date' | 'range' | null>(null);
  const [date, setDate] = React.useState<string | null>(TODAY);
  const [range, setRange] = React.useState<DateRange | null>(null);
  const [confirmed, setConfirmed] = React.useState('Nothing confirmed yet');
  const close = () => setOpen(null);

  return (
    <Page>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Status testID="picker-value">{confirmed}</Status>
        <View style={styles.buttons}>
          <OpenButton label="Date in a sheet" onPress={() => setOpen('date')} />
          <OpenButton label="Range in a dialog" onPress={() => setOpen('range')} />
        </View>

        <DatePicker
          value={date}
          locale="en-US"
          clearLabel="Clear"
          calendarProps={CALENDAR}
          onConfirm={(value) => {
            setDate(value);
            setConfirmed(value ?? 'No date');
          }}
        />

        <Text style={styles.heading}>Every 2 weeks on Mon and Thu</Text>
        <Text testID="picker-recurrence" style={styles.row}>
          {RECURRENCE.join('\n')}
        </Text>
        <Text style={styles.heading}>One instant in two time zones</Text>
        <Text testID="picker-zones" style={styles.row}>
          {ZONES}
        </Text>
      </ScrollView>

      <DatePickerModal
        visible={open === 'date'}
        value={date}
        locale="en-US"
        bottomInset={Math.min(insets.bottom, 34) + 12}
        calendarProps={CALENDAR}
        onCancel={close}
        onConfirm={(value) => {
          setDate(value);
          setConfirmed(value ?? 'No date');
          close();
        }}
      />
      <DatePickerModal
        visible={open === 'range'}
        mode="range"
        presentation="dialog"
        value={range}
        minDate={TODAY}
        locale="en-US"
        calendarProps={CALENDAR}
        onCancel={close}
        onConfirm={(value) => {
          setRange(value);
          setConfirmed(value ? `${value.start} → ${value.end}` : 'No range');
          close();
        }}
      />
    </Page>
  );
}

function OpenButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.button}
      onPress={onPress}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: 'row', columnGap: 8, marginBottom: 16 },
  button: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#f0f0f2',
    alignItems: 'center',
  },
  buttonText: { fontSize: 14, fontWeight: '600', color: '#111111' },
  heading: { fontSize: 13, color: '#8a8a8e', marginTop: 20 },
  row: { fontSize: 14, color: '#111111', marginTop: 4 },
});
