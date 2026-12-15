import * as React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { YearView } from 'react-native-ichie';
import type { DayData } from 'react-native-ichie';

import { TODAY, seeded } from '../../lib/data';
import { Page, Status } from '../../lib/ui';

/** A dot on roughly one day in five, to show marks at this size. */
function marks(year: number): Record<string, DayData> {
  const days: Record<string, DayData> = {};
  for (let month = 1; month <= 12; month++) {
    for (let day = 1; day <= 28; day++) {
      const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      if (seeded(date) < 0.2) days[date] = { dots: ['#ff3b30'] };
    }
  }
  return days;
}

export default function YearScreen() {
  const [year, setYear] = React.useState(2026);
  const [pressed, setPressed] = React.useState('Press a month or a day');
  const days = React.useMemo(() => marks(year), [year]);
  return (
    <Page>
      <Status testID="year-pressed">{pressed}</Status>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Previous year"
          hitSlop={12}
          onPress={() => setYear(year - 1)}>
          <Text style={styles.arrow}>‹</Text>
        </Pressable>
        <Text style={styles.year}>{year}</Text>
        <Pressable accessibilityLabel="Next year" hitSlop={12} onPress={() => setYear(year + 1)}>
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      </View>
      <YearView
        year={year}
        today={TODAY}
        locale="en-US"
        days={days}
        onMonthPress={(month) => setPressed(`Month ${month}`)}
        onDayPress={(info) => setPressed(`Day ${info.date}`)}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  year: { fontSize: 28, fontWeight: '800', color: '#111111' },
  arrow: { fontSize: 30, color: '#111111', paddingHorizontal: 8 },
});
