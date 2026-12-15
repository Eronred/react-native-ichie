import * as React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Calendar,
  CalendarThemeProvider,
  useCalendarAppearance,
} from 'react-native-ichie';
import type { CalendarPalette, Selection } from 'react-native-ichie';

import { MONTH, TODAY } from '../../lib/data';
import { Page, Status } from '../../lib/ui';

const SCHEMES = ['light', 'dark', 'system'] as const;
const SCALES = [1, 1.25, 'system'] as const;
// Two colors are enough to rebrand everything.
const BRAND: Partial<CalendarPalette> = { accent: '#7c3aed', mark: '#f59e0b' };
function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <View style={styles.choice}>
      <Text style={styles.choiceLabel}>{label}</Text>
      {options.map((option) => (
        <Pressable
          key={option}
          accessibilityRole="button"
          accessibilityLabel={`${label} ${option}`}
          accessibilityState={{ selected: option === value }}
          onPress={() => onChange(option)}
          style={[styles.option, option === value && styles.optionOn]}>
          <Text style={[styles.optionText, option === value && styles.optionTextOn]}>{option}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** The app's own surface follows the calendar's scheme through the same hook. */
function Card({ children }: { children: React.ReactNode }) {
  const { palette } = useCalendarAppearance();
  const dark = palette.text !== '#111111';
  return <View style={[styles.card, dark && styles.cardDark]}>{children}</View>;
}

export default function ThemeScreen() {
  const [scheme, setScheme] = React.useState<(typeof SCHEMES)[number]>('light');
  const [scale, setScale] = React.useState<(typeof SCALES)[number]>(1);
  const [brand, setBrand] = React.useState<'default' | 'brand'>('default');
  const [selection, setSelection] = React.useState<Selection>(['2026-07-08', '2026-07-12']);
  return (
    <Page>
      <Status testID="theme-state">
        {scheme} · {brand} · scale {scale}
      </Status>
      <Choice label="Scheme" options={SCHEMES} value={scheme} onChange={setScheme} />
      <Choice label="Text" options={SCALES} value={scale} onChange={setScale} />
      <Choice
        label="Palette"
        options={['default', 'brand'] as const}
        value={brand}
        onChange={setBrand}
      />
      <CalendarThemeProvider
        scheme={scheme}
        fontScale={scale}
        palette={brand === 'brand' ? BRAND : undefined}>
        <Card>
          <Calendar
            month={MONTH}
            today={TODAY}
            locale="en-US"
            header
            swipeable
            showWeekNumbers
            selectionMode="range"
            selection={selection}
            onSelectionChange={setSelection}
            days={{ '2026-07-22': { progress: 0.7 }, '2026-07-23': { badge: 'DUE' } }}
            cellHeight={46}
          />
        </Card>
        <Card>
          <Calendar mode="week" date={TODAY} today={TODAY} locale="en-US" header swipeable />
        </Card>
      </CalendarThemeProvider>
    </Page>
  );
}

const styles = StyleSheet.create({
  choice: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  choiceLabel: { width: 64, fontSize: 13, color: '#6e6e73' },
  option: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#e9e9ee',
  },
  optionOn: { backgroundColor: '#111111' },
  optionText: { fontSize: 13, color: '#111111' },
  optionTextOn: { color: '#ffffff' },
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 12, marginTop: 8 },
  cardDark: { backgroundColor: '#000000' },
});
