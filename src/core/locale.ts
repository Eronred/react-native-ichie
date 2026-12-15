import { DateString, MonthString, parseDate } from './date';

export type WeekdayFormat = 'narrow' | 'short' | 'long';

/** Names for a locale that `Intl` does not know, or that you want to word yourself. */
export interface LocaleNames {
  /** 12 names, January first. */
  monthNames: readonly string[];
  monthNamesShort?: readonly string[];
  /** 7 names, Sunday first. */
  dayNames: readonly string[];
  dayNamesShort?: readonly string[];
  dayNamesNarrow?: readonly string[];
  /** Labels used by the built-in header and helpers. */
  today?: string;
  previous?: string;
  next?: string;
  /** Labels of the knob that opens a week into a month. */
  expand?: string;
  collapse?: string;
}

/**
 * Registered locales. Same shape as `LocaleConfig` of react-native-calendars:
 * `LocaleConfig.locales.fr = {...}; LocaleConfig.defaultLocale = 'fr';`
 * Without a registered locale, names come from `Intl` for the given BCP 47 tag.
 */
export const LocaleConfig: { locales: Record<string, LocaleNames>; defaultLocale: string } = {
  locales: {},
  defaultLocale: '',
};

export function registerLocale(code: string, names: LocaleNames, makeDefault = false): void {
  LocaleConfig.locales[code] = names;
  if (makeDefault) LocaleConfig.defaultLocale = code;
}

export function setDefaultLocale(code: string): void {
  LocaleConfig.defaultLocale = code;
}

function resolve(locale: string | undefined): {
  code: string | undefined;
  names: LocaleNames | undefined;
} {
  const code = locale ?? (LocaleConfig.defaultLocale || undefined);
  return { code, names: code === undefined ? undefined : LocaleConfig.locales[code] };
}

const ENGLISH_LABELS = {
  today: 'Today',
  previous: 'Previous',
  next: 'Next',
  expand: 'Show month',
  collapse: 'Show week',
} as const;

/** A label of the locale, in English when the locale has none. */
export function localeLabel(key: keyof typeof ENGLISH_LABELS, locale?: string): string {
  return resolve(locale).names?.[key] ?? ENGLISH_LABELS[key];
}

function monthPart(
  names: LocaleNames,
  month: number,
  style: Intl.DateTimeFormatOptions['month']
): string {
  if (style === 'numeric') return String(month);
  if (style === '2-digit') return String(month).padStart(2, '0');
  const long = names.monthNames[month - 1];
  if (style === 'short') return names.monthNamesShort?.[month - 1] ?? long.slice(0, 3);
  if (style === 'narrow') return long.slice(0, 1);
  return long;
}

function weekdayPart(names: LocaleNames, weekday: number, format: WeekdayFormat): string {
  const long = names.dayNames[weekday];
  if (format === 'long') return long;
  if (format === 'short') return names.dayNamesShort?.[weekday] ?? long.slice(0, 3);
  return names.dayNamesNarrow?.[weekday] ?? long.slice(0, 1);
}

const FALLBACK_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
const FALLBACK_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const cache = new Map<string, Intl.DateTimeFormat | null>();

function formatter(locale: string | undefined, options: Intl.DateTimeFormatOptions) {
  const key = `${locale ?? ''}|${JSON.stringify(options)}`;
  let f = cache.get(key);
  if (f === undefined) {
    try {
      f = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
    } catch {
      f = null;
    }
    cache.set(key, f);
  }
  return f;
}

function utc(date: DateString): Date {
  const { year, month, day } = parseDate(date);
  return new Date(Date.UTC(year, month - 1, day));
}

/** Name of a weekday, 0 = Sunday … 6 = Saturday. */
export function weekdayName(
  weekday: number,
  format: WeekdayFormat = 'short',
  locale?: string
): string {
  const { code, names } = resolve(locale);
  if (names) return weekdayPart(names, weekday, format);
  const f = formatter(code, { weekday: format });
  // 2023-01-01 was a Sunday
  if (f) return f.format(new Date(Date.UTC(2023, 0, 1 + weekday)));
  const name = FALLBACK_WEEKDAYS[weekday];
  return format === 'long' ? name : name.slice(0, format === 'narrow' ? 1 : 3);
}

/** Weekday names in display order for the given first day of week. */
export function weekdayNames(
  firstDay = 1,
  format: WeekdayFormat = 'short',
  locale?: string
): string[] {
  return Array.from({ length: 7 }, (_, i) => weekdayName((firstDay + i) % 7, format, locale));
}

export function formatMonth(
  month: MonthString,
  locale?: string,
  options: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' }
): string {
  const { code, names } = resolve(locale);
  if (names) {
    const parts: string[] = [];
    if (options.month) parts.push(monthPart(names, Number(month.slice(5, 7)), options.month));
    if (options.year)
      parts.push(options.year === '2-digit' ? month.slice(2, 4) : month.slice(0, 4));
    return parts.join(' ');
  }
  const f = formatter(code, options);
  if (f) return f.format(utc(`${month.slice(0, 7)}-01`));
  return `${FALLBACK_MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

export function formatDate(
  date: DateString,
  locale?: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }
): string {
  const { code, names } = resolve(locale);
  if (names) {
    const { year, month, day } = parseDate(date);
    const rest: string[] = [];
    if (options.day)
      rest.push(options.day === '2-digit' ? String(day).padStart(2, '0') : String(day));
    if (options.month) rest.push(monthPart(names, month, options.month));
    if (options.year) rest.push(options.year === '2-digit' ? String(year).slice(2) : String(year));
    const weekday = options.weekday
      ? weekdayPart(names, (utc(date).getUTCDay() + 7) % 7, options.weekday)
      : '';
    return [weekday, rest.join(' ')].filter(Boolean).join(', ');
  }
  const f = formatter(code, options);
  return f ? f.format(utc(date)) : date;
}
