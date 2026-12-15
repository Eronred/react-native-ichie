import { Stack } from 'expo-router';
import * as React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Calendar, formatDate, formatMonth, monthOf } from 'react-native-ichie';
import type { CalendarTheme, Selection } from 'react-native-ichie';

import { Screen } from '../../lib/ui';
import type { DayData } from 'react-native-ichie';

import { MONTH, TODAY, datesAround } from '../../lib/data';

const PAPER = '#dcd8d1';
const INK = '#1c1c1c';
const ACCENT = '#ee6c43';
const MUTED = '#8c7b66';

const theme: CalendarTheme = {
  day: { shape: 'circle', inset: 2, backgroundColor: '#cbc5bb', showLabel: false },
  variants: { past: { backgroundColor: 'transparent', borderColor: '#bdb6ac', borderWidth: 1 } },
  today: { backgroundColor: ACCENT, borderWidth: 0 },
  selected: { backgroundColor: INK, borderWidth: 0 },
};

const DAYS: Record<string, DayData> = Object.fromEntries(
  datesAround(400, -1).map((date) => [date, { variant: 'past' }])
);
const upper = (text: string) => text.replace('.', '').toUpperCase();

export default function PosterScreen() {
  const [selection, setSelection] = React.useState<Selection>(['2026-07-01']);
  const [month, setMonth] = React.useState(MONTH);
  // The big number follows the picked day while its month is on screen.
  const picked = selection[0] ?? TODAY;
  const shown = monthOf(picked) === month ? picked : null;
  return (
    <Screen transparentHeader style={styles.screen}>
      <Stack.Screen
        options={{
          title: '',
          headerTransparent: true,
          headerTintColor: INK,
          headerShadowVisible: false,
        }}
      />
      <View style={styles.spacer} />
      <Text testID="poster-day" style={styles.day}>
        {shown ? Number(shown.slice(8)) : '·'}
      </Text>
      <View style={styles.row}>
        <View>
          <Text style={styles.month}>{upper(formatMonth(month, 'fr-FR', { month: 'long' }))}</Text>
          <Text style={styles.year}>{month.slice(0, 4)}</Text>
        </View>
        <Text style={styles.weekday}>
          {shown ? upper(formatDate(shown, 'fr-FR', { weekday: 'short' })) : ''}
        </Text>
      </View>
      <Calendar
        month={MONTH}
        today={TODAY}
        locale="fr-FR"
        swipeable
        fixedWeeks
        onMonthChange={setMonth}
        weekdayFormat="long"
        weekdayStyle={styles.weekdayName}
        showOutsideDays={false}
        selectionMode="single"
        selection={selection}
        onSelectionChange={(s) => s.length > 0 && setSelection(s)}
        days={DAYS}
        theme={theme}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: PAPER, paddingHorizontal: 14, paddingBottom: 24 },
  spacer: { flex: 1 },
  day: {
    fontSize: 190,
    lineHeight: 196,
    fontWeight: '800',
    color: ACCENT,
    letterSpacing: -6,
    textAlign: 'left',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 18,
  },
  month: { fontSize: 38, lineHeight: 40, fontWeight: '800', color: INK, textAlign: 'left' },
  year: { fontSize: 38, lineHeight: 40, fontWeight: '500', color: MUTED, textAlign: 'left' },
  weekday: { fontSize: 38, lineHeight: 40, fontWeight: '800', color: MUTED },
  weekdayName: { fontSize: 7.5, fontWeight: '600', color: '#3b3630', textTransform: 'capitalize' },
});
