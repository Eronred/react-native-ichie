import * as React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, LocaleConfig, formatDate } from 'react-native-ichie';

import { MONTH, TODAY } from '../../lib/data';
import { Page, Status } from '../../lib/ui';

// Same shape as react-native-calendars' LocaleConfig.
LocaleConfig.locales['es-custom'] = {
  monthNames: [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ],
  monthNamesShort: [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ],
  dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  dayNamesShort: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
  today: 'Hoy',
  previous: 'Mes anterior',
  next: 'Mes siguiente',
};

const LOCALES = [
  { code: 'es-custom', label: 'Español (registered)' },
  { code: 'de-DE', label: 'Deutsch' },
  { code: 'ja-JP', label: '日本語' },
  { code: 'ar', label: 'العربية' },
] as const;

export default function LocaleScreen() {
  const [locale, setLocale] = React.useState<string>('es-custom');
  const [pressed, setPressed] = React.useState(TODAY);
  return (
    <Page>
      <View style={styles.chips}>
        {LOCALES.map((l) => (
          <Pressable
            key={l.code}
            accessibilityRole="button"
            accessibilityLabel={l.code}
            accessibilityState={{ selected: locale === l.code }}
            style={[styles.chip, locale === l.code && styles.chipActive]}
            onPress={() => setLocale(l.code)}>
            <Text style={[styles.chipText, locale === l.code && styles.chipTextActive]}>
              {l.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <Status testID="locale-pressed">{formatDate(pressed, locale)}</Status>
      <Calendar
        month={MONTH}
        today={TODAY}
        locale={locale}
        header
        swipeable
        selectionMode="single"
        disabledWeekdays={[0, 6]}
        onDayPress={(d) => setPressed(d.date)}
        cellHeight={46}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 16, backgroundColor: '#f0f0f2' },
  chipActive: { backgroundColor: '#111111' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#111111' },
  chipTextActive: { color: '#ffffff' },
});
