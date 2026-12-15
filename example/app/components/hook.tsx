import * as React from 'react';
import { I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, useCalendar } from 'react-native-ichie';

import { TODAY } from '../../lib/data';
import { Page } from '../../lib/ui';

const MODES = [
  { mode: 'week', label: 'Week' },
  { mode: 'month', label: 'Month' },
] as const;

export default function HookScreen() {
  // The hook owns the page and the selection; everything around the grid is plain React Native.
  const calendar = useCalendar({
    mode: 'week',
    initialDate: TODAY,
    today: TODAY,
    locale: 'en-US',
    selectionMode: 'single',
    initialSelection: [TODAY],
  });
  return (
    <Page>
      <View style={styles.segments}>
        {MODES.map(({ mode, label }) => (
          <Pressable
            key={mode}
            accessibilityRole="button"
            accessibilityLabel={`${label} mode`}
            accessibilityState={{ selected: calendar.mode === mode }}
            style={[styles.segment, calendar.mode === mode && styles.segmentActive]}
            onPress={() => calendar.setMode(mode)}>
            <Text style={styles.segmentText}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.bar}>
        <Step label="Previous" pointsLeft={!I18nManager.isRTL} onPress={calendar.previous} />
        <Text testID="hook-title" style={styles.title}>
          {calendar.title}
        </Text>
        <Step label="Next" pointsLeft={I18nManager.isRTL} onPress={calendar.next} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go to today"
          accessibilityState={{ disabled: calendar.showsToday }}
          disabled={calendar.showsToday}
          hitSlop={8}
          onPress={calendar.goToToday}>
          <Text style={[styles.today, calendar.showsToday && styles.todayDisabled]}>Today</Text>
        </Pressable>
      </View>
      <Calendar
        {...calendar.props}
        swipeable
        onSelectionChange={(s) => {
          calendar.setSelection(s);
          // Keep the page on the picked day, so switching mode stays on it.
          if (s[0]) calendar.goTo(s[0]);
        }}
        cellHeight={46}
      />
    </Page>
  );
}

function Step({
  label,
  pointsLeft,
  onPress,
}: {
  label: string;
  pointsLeft: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={styles.step}
      onPress={onPress}>
      <Text style={styles.stepText}>{pointsLeft ? '‹' : '›'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  segments: {
    flexDirection: 'row',
    backgroundColor: '#eeeef0',
    borderRadius: 10,
    padding: 3,
    marginBottom: 16,
  },
  segment: { flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center' },
  segmentActive: { backgroundColor: '#ffffff' },
  segmentText: { fontSize: 14, fontWeight: '600', color: '#111111' },
  bar: { flexDirection: 'row', alignItems: 'center', columnGap: 8, marginBottom: 12 },
  step: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0f0f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { fontSize: 22, lineHeight: 24, color: '#111111' },
  title: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: '#111111' },
  today: { fontSize: 14, fontWeight: '600', color: '#007aff' },
  todayDisabled: { color: '#c4c4c8' },
});
