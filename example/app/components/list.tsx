import { Stack } from 'expo-router';
import * as React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CalendarList } from 'react-native-ichie';
import type { CalendarListRef, DayData, Selection } from 'react-native-ichie';

import { MONTH, TODAY } from '../../lib/data';
import { Status, Screen } from '../../lib/ui';

const DAYS: Record<string, DayData> = {
  '2026-07-04': { dots: ['#f4673a'] },
  '2026-07-14': { dots: ['#5b3df5', '#6dd67a'] },
  '2026-08-03': { dots: ['#5b3df5'] },
};

export default function ListScreen() {
  const ref = React.useRef<CalendarListRef>(null);
  const [visible, setVisible] = React.useState(MONTH);
  const [selection, setSelection] = React.useState<Selection>(['2026-07-28', '2026-08-04']);
  const jump = (label: string, month: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={() => ref.current?.scrollToMonth(month)}>
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
  return (
    <Screen style={styles.screen}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.links}>
              {jump('Jan 2030', '2030-01')}
              {jump('Today', MONTH)}
            </View>
          ),
        }}
      />
      <Status testID="visible-month">
        Showing {visible} ·{' '}
        {selection.length === 2
          ? `${selection[0]} → ${selection[1]}`
          : (selection[0] ?? 'no selection')}
      </Status>
      <CalendarList
        ref={ref}
        initialMonth={MONTH}
        today={TODAY}
        locale="en-US"
        selectionMode="range"
        selection={selection}
        onSelectionChange={setSelection}
        onVisibleMonthChange={setVisible}
        days={DAYS}
        showOutsideDays={false}
        cellHeight={46}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff', paddingHorizontal: 16, paddingTop: 12 },
  links: { flexDirection: 'row', columnGap: 16, paddingHorizontal: 6 },
  link: { fontSize: 15, fontWeight: '600', color: '#007aff' },
});
