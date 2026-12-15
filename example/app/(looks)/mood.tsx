import { Stack } from 'expo-router';
import * as React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, formatDate, formatMonth } from 'react-native-ichie';
import type { CalendarRef, CalendarTheme, DayData } from 'react-native-ichie';

import { MONTH, TODAY } from '../../lib/data';
import { setMood, useMoods } from '../../lib/store';
import { Screen } from '../../lib/ui';

const PAPER = '#ebece6';
const INK = '#1d1d1b';
const COLUMNS = 5;
const GAP = 12;
const PADDING = 20;

const MOODS = [
  { name: 'happy', color: '#f9d86e', face: '•ᴗ•' },
  { name: 'playful', color: '#f3ae68', face: '•ᴗ<' },
  { name: 'calm', color: '#d6e5ab', face: '˘ ˘' },
  { name: 'worried', color: '#c6a9d6', face: '•︵•' },
  { name: 'angry', color: '#ee5f6e', face: '>︿<' },
  { name: 'sad', color: '#86a3c0', face: '•́︵•̀' },
  { name: 'neutral', color: '#6dcb83', face: '•_•' },
  { name: 'tired', color: '#a58763', face: '¬_¬' },
] as const;

// One look per mood; a day without one is an outlined circle with its number.
const theme: CalendarTheme = {
  day: {
    shape: 'circle',
    inset: 0,
    borderColor: '#a9a9a6',
    borderWidth: 1.5,
    textColor: '#a9a9a6',
    fontSize: 17,
    fontWeight: '800',
    glyphSize: 19,
  },
  // Today looks like any other day here.
  today: {},
  variants: Object.fromEntries(
    MOODS.map((mood) => [
      mood.name,
      { backgroundColor: mood.color, borderWidth: 0, textColor: INK },
    ])
  ),
};

/**
 * A month that ignores weekdays: `columns={5}` lets its days flow five to a row, drawn
 * in one native view like any other month.
 */
export default function MoodScreen() {
  const ref = React.useRef<CalendarRef>(null);
  const moods = useMoods();
  const days = React.useMemo(() => {
    const result: Record<string, DayData> = {};
    for (const [date, mood] of Object.entries(moods)) {
      result[date] = {
        variant: MOODS[mood].name,
        glyph: MOODS[mood].face,
        accessibilityLabel: `${formatDate(date, 'en-US', { month: 'long', day: 'numeric' })}, ${MOODS[mood].name}`,
      };
    }
    return result;
  }, [moods]);
  const cycle = (date: string) => setMood(date, ((moods[date] ?? -1) + 1) % MOODS.length);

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
      <Calendar
        ref={ref}
        month={MONTH}
        today={TODAY}
        locale="en-US"
        columns={COLUMNS}
        gap={GAP}
        swipeable
        days={days}
        theme={theme}
        onDayPress={(day) => cycle(day.date)}
        onDayLongPress={(day) => setMood(day.date, null)}
        header={({ month, previous, next }) => (
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              hitSlop={12}
              onPress={previous}>
              <Text style={styles.arrow}>‹</Text>
            </Pressable>
            <View style={styles.heading}>
              <Text style={styles.year}>{month.slice(0, 4)}</Text>
              <View>
                <View style={styles.highlight} />
                <Text accessibilityRole="header" style={styles.month}>
                  {formatMonth(month, 'en-US', { month: 'long' })}
                </Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              hitSlop={12}
              onPress={next}>
              <Text style={styles.arrow}>›</Text>
            </Pressable>
          </View>
        )}
      />

      <View style={styles.footer}>
        <Text style={styles.hint}>Tap a day to change its mood, long-press to clear it.</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Log today's mood"
          style={styles.add}
          onPress={() => {
            ref.current?.goTo(MONTH);
            cycle(TODAY);
          }}>
          <Text style={styles.addText}>+</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: PAPER, paddingHorizontal: PADDING },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 28,
    marginBottom: 28,
  },
  heading: { alignItems: 'center', minWidth: 150 },
  arrow: { fontSize: 30, color: INK },
  year: { fontSize: 15, color: INK, fontFamily: 'Georgia' },
  month: { fontSize: 26, color: INK, fontFamily: 'Georgia', paddingHorizontal: 10 },
  highlight: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 2,
    height: 14,
    backgroundColor: '#a8d8ae',
  },
  day: { alignItems: 'center', justifyContent: 'center' },
  footer: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 16 },
  hint: { fontSize: 12, color: '#8f908a', marginBottom: 10 },
  add: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 3,
    borderColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: { fontSize: 40, lineHeight: 44, fontWeight: '300', color: INK },
});
