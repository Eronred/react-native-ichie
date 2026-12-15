import * as React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Calendar,
  addMonths,
  daysInMonth,
  formatDate,
  monthOf,
  useToday,
} from 'react-native-ichie';
import type { CalendarTheme, DayData, Selection } from 'react-native-ichie';

import { Page, Status } from '../../lib/ui';

interface Weather {
  /** Highest temperature of the day in °C. */
  high: number;
  /** Rain of the day in mm. */
  rain: number;
}

type Loaded<T> = { data: T; ms: number } | { error: string };

const PLACE = { latitude: 40.71, longitude: -74.01, timeZone: 'America/New_York', country: 'US' };

async function getJson(url: string, signal: AbortSignal): Promise<any> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/** Daily weather of one month, up to `today`: the archive has no future. */
async function fetchWeather(
  month: string,
  today: string,
  signal: AbortSignal
): Promise<Record<string, Weather>> {
  const start = `${month}-01`;
  if (start > today) return {};
  const last = `${month}-${String(daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5)))).padStart(2, '0')}`;
  const end = last > today ? today : last;
  const json = await getJson(
    'https://archive-api.open-meteo.com/v1/archive' +
      `?latitude=${PLACE.latitude}&longitude=${PLACE.longitude}` +
      `&start_date=${start}&end_date=${end}` +
      '&daily=temperature_2m_max,precipitation_sum' +
      `&timezone=${encodeURIComponent(PLACE.timeZone)}`,
    signal
  );
  const days: Record<string, Weather> = {};
  const dates: string[] = json.daily?.time ?? [];
  dates.forEach((date, index) => {
    const high = json.daily.temperature_2m_max[index];
    // The last few days are not in the archive yet.
    if (typeof high !== 'number') return;
    days[date] = { high, rain: json.daily.precipitation_sum[index] ?? 0 };
  });
  return days;
}

async function fetchHolidays(year: string, signal: AbortSignal): Promise<Record<string, string>> {
  const json = await getJson(
    `https://date.nager.at/api/v3/PublicHolidays/${year}/${PLACE.country}`,
    signal
  );
  const days: Record<string, string> = {};
  for (const holiday of json) days[holiday.date] = holiday.name;
  return days;
}

/**
 * Loads `load(key)` once per key and keeps every answer, so going back to a month shows
 * it at once. A request whose key is no longer shown is aborted.
 */
function useLoaded<T>(key: string, load: (key: string, signal: AbortSignal) => Promise<T>) {
  const [loaded, setLoaded] = React.useState<Record<string, Loaded<T>>>({});
  const known = key in loaded;
  const run = React.useEffectEvent(load);

  React.useEffect(() => {
    if (known) return;
    const controller = new AbortController();
    const started = Date.now();
    run(key, controller.signal).then(
      (data) => setLoaded((all) => ({ ...all, [key]: { data, ms: Date.now() - started } })),
      (error: Error) => {
        if (controller.signal.aborted) return;
        setLoaded((all) => ({ ...all, [key]: { error: error.message } }));
      }
    );
    return () => controller.abort();
  }, [key, known]);

  const retry = () =>
    setLoaded((all) => {
      const { [key]: _dropped, ...rest } = all;
      return rest;
    });

  return { result: loaded[key], loading: !known, retry };
}

// Colder to hotter.
const LEVELS = ['#dbeafe', '#e0f2fe', '#fef3c7', '#fed7aa', '#fca5a5'];

function levelOf(high: number): number {
  if (high < 8) return 0;
  if (high < 15) return 1;
  if (high < 22) return 2;
  if (high < 29) return 3;
  return 4;
}

const THEME: CalendarTheme = {
  day: { shape: 'roundedRect', cornerRadius: 9, inset: 2, fontSize: 14, captionFontSize: 8 },
  variants: {
    ...Object.fromEntries(LEVELS.map((color, level) => [`t${level}`, { backgroundColor: color }])),
    holiday: { badgeColor: '#111111', badgeTextColor: '#ffffff', badgeFontSize: 7 },
  },
};

export default function RemoteScreen() {
  const today = useToday();
  const [month, setMonth] = React.useState(() => monthOf(today));
  const [selection, setSelection] = React.useState<Selection>([today]);

  const weather = useLoaded(month, (key, signal) => fetchWeather(key, today, signal));
  const holidays = useLoaded(month.slice(0, 4), fetchHolidays);

  const weatherDays = weather.result && 'data' in weather.result ? weather.result.data : undefined;
  const holidayDays =
    holidays.result && 'data' in holidays.result ? holidays.result.data : undefined;

  const days = React.useMemo(() => {
    const marks: Record<string, DayData> = {};
    for (const [date, { high, rain }] of Object.entries(weatherDays ?? {})) {
      marks[date] = {
        variant: `t${levelOf(high)}`,
        caption: `${Math.round(high)}°`,
        dots: rain >= 1 ? ['#2563eb'] : undefined,
      };
    }
    for (const date of Object.keys(holidayDays ?? {})) {
      const variant = marks[date]?.variant;
      marks[date] = {
        ...marks[date],
        variant: typeof variant === 'string' ? [variant, 'holiday'] : 'holiday',
        badge: 'OFF',
      };
    }
    return marks;
  }, [weatherDays, holidayDays]);

  const error =
    (weather.result && 'error' in weather.result && weather.result.error) ||
    (holidays.result && 'error' in holidays.result && holidays.result.error);

  let status = `Loading ${month}…`;
  if (error) status = `Failed: ${error}`;
  else if (weather.result && 'data' in weather.result) {
    const count = Object.keys(weather.result.data).length;
    status = `${month} · ${count} days from the network in ${weather.result.ms} ms`;
  }

  const picked = selection[0];
  const pickedWeather = picked ? weatherDays?.[picked] : undefined;
  const pickedHoliday = picked ? holidayDays?.[picked] : undefined;

  return (
    <Page>
      <Status testID="remote-status">{status}</Status>
      {error ? (
        <Pressable
          accessibilityRole="button"
          style={styles.retry}
          onPress={() => {
            weather.retry();
            holidays.retry();
          }}>
          <Text style={styles.retryLabel}>Try again</Text>
        </Pressable>
      ) : null}
      <Calendar
        month={month}
        onMonthChange={setMonth}
        locale="en-US"
        swipeable
        header={{ loading: weather.loading || holidays.loading }}
        maxDate={`${addMonths(monthOf(today), 12)}-28`}
        selectionMode="single"
        selection={selection}
        onSelectionChange={setSelection}
        days={days}
        theme={THEME}
        cellHeight={52}
      />
      {picked ? (
        <View style={styles.detail}>
          <Text style={styles.detailTitle}>
            {formatDate(picked, 'en-US', { weekday: 'long', day: 'numeric', month: 'long' })}
          </Text>
          <Text testID="remote-detail" style={styles.detailLine}>
            {pickedWeather
              ? `High ${pickedWeather.high.toFixed(1)} °C · rain ${pickedWeather.rain.toFixed(1)} mm`
              : 'No weather for this day'}
          </Text>
          {pickedHoliday ? <Text style={styles.detailLine}>{pickedHoliday}</Text> : null}
        </View>
      ) : null}
      <Text style={styles.source}>
        New York. Weather from Open-Meteo, public holidays from Nager.Date, fetched per month.
      </Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  retry: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#111111',
    marginBottom: 8,
  },
  retryLabel: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
  detail: { marginTop: 16, paddingHorizontal: 4, gap: 4 },
  detailTitle: { fontSize: 17, fontWeight: '600', color: '#111111' },
  detailLine: { fontSize: 14, color: '#3c3c43' },
  source: { marginTop: 16, paddingHorizontal: 4, fontSize: 12, color: '#8a8a8e' },
});
