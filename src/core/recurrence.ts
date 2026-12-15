import {
  DateString,
  addDays,
  addMonths,
  daysInMonth,
  diffDays,
  diffMonths,
  monthOf,
  parseDate,
  startOfWeek,
  weekdayOf,
} from './date';

/** How an event repeats. The subset of RFC 5545 that calendars use day to day. */
export interface RecurrenceRule {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  /** Every n-th day/week/month/year. Default 1. */
  interval?: number;
  /** Weekly: weekdays it falls on, 0 = Sunday. Default: the weekday of the start. */
  weekdays?: readonly number[];
  /** Stop after this many occurrences… */
  count?: number;
  /** …or on this date, inclusive. With both, whichever comes first. */
  until?: DateString;
  /** Dates to skip. A skipped date still uses up one of `count`, as an EXDATE does. */
  except?: readonly DateString[];
}

export interface RecurrenceOptions {
  /**
   * First day of the week, 0 = Sunday … 6 = Saturday. Default 1. It only matters for a
   * weekly rule with several weekdays and an interval above 1: "every 2 weeks" counts
   * weeks from the one that holds the start.
   */
  firstDay?: number;
}

/**
 * A rule seen as numbered periods (days, weeks or months) from the start. Dates grow
 * with the period, so a window of dates is a window of periods.
 */
interface Series {
  /** The period a date falls in; negative before the start. */
  periodOf(date: DateString): number;
  /** The occurrences in a period, in order. */
  datesIn(period: number): DateString[];
  /** How many occurrences the periods before this one hold. */
  countBefore(period: number): number;
}

function fail(message: string): never {
  throw new Error(`[ichie] ${message}`);
}

function dailySeries(start: DateString, interval: number): Series {
  return {
    periodOf: (date) => Math.floor(diffDays(date, start) / interval),
    datesIn: (period) => [addDays(start, period * interval)],
    countBefore: (period) => period,
  };
}

function weeklySeries(
  start: DateString,
  interval: number,
  weekdays: readonly number[],
  firstDay: number
): Series {
  for (const weekday of weekdays) {
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
      fail(`Invalid weekday ${weekday} in a recurrence rule, expected 0 (Sunday) to 6`);
    }
  }
  const firstWeek = startOfWeek(start, firstDay);
  const step = 7 * interval;
  // Days from the start of a week to each occurrence in it, in order.
  const offsets = [...new Set(weekdays.map((weekday) => (weekday - firstDay + 7) % 7))].sort(
    (a, b) => a - b
  );
  const datesIn = (period: number) =>
    offsets
      .map((offset) => addDays(firstWeek, period * step + offset))
      // Only cuts the first week: the days of it before the start.
      .filter((date) => date >= start);
  const inFirstWeek = datesIn(0).length;
  return {
    periodOf: (date) => Math.floor(diffDays(date, firstWeek) / step),
    datesIn,
    countBefore: (period) => (period <= 0 ? 0 : inFirstWeek + (period - 1) * offsets.length),
  };
}

/** Also yearly rules: a year is 12 months, and February 29 is a day some Februaries lack. */
function monthlySeries(start: DateString, interval: number): Series {
  const startMonth = monthOf(start);
  const { day } = parseDate(start);
  const datesIn = (period: number) => {
    const month = addMonths(startMonth, period * interval);
    const fits = day <= daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5, 7)));
    return fits ? [`${month}-${start.slice(8, 10)}`] : [];
  };
  return {
    periodOf: (date) => Math.floor(diffMonths(monthOf(date), startMonth) / interval),
    datesIn,
    countBefore: (period) => {
      // Every month has a 28th; later days have to be looked up month by month.
      if (day <= 28) return period;
      let count = 0;
      for (let p = 0; p < period; p++) count += datesIn(p).length;
      return count;
    },
  };
}

function seriesOf(start: DateString, rule: RecurrenceRule, firstDay: number): Series {
  const interval = rule.interval ?? 1;
  if (!Number.isInteger(interval) || interval < 1) {
    fail(`Invalid recurrence interval ${interval}, expected a whole number from 1`);
  }
  switch (rule.frequency) {
    case 'daily':
      return dailySeries(start, interval);
    case 'weekly': {
      const weekdays = rule.weekdays?.length ? rule.weekdays : [weekdayOf(start)];
      return weeklySeries(start, interval, weekdays, firstDay);
    }
    case 'monthly':
      return monthlySeries(start, interval);
    case 'yearly':
      return monthlySeries(start, interval * 12);
    default:
      return fail(`Unknown recurrence frequency "${String(rule.frequency)}"`);
  }
}

/**
 * The dates of a recurring event inside [from, to], both inclusive, in order.
 *
 * - Monthly on the 29th, 30th or 31st skips the months that are too short, and yearly
 *   on February 29 skips the years that are not leap years, as RFC 5545 says. A skipped
 *   month or year is not an occurrence, so it does not use up `count`.
 * - `count` counts from `start`, not from `from`: occurrences before the window use it up.
 * - A weekly rule only falls on its `weekdays`. When the start is not one of them, the
 *   first occurrence is the first such weekday after it.
 * - The work depends on the size of the window, not on how far it is from the start.
 */
export function expandRecurrence(
  start: DateString,
  rule: RecurrenceRule,
  from: DateString,
  to: DateString,
  options: RecurrenceOptions = {}
): DateString[] {
  const series = seriesOf(start, rule, options.firstDay ?? 1);
  const last = rule.until !== undefined && rule.until < to ? rule.until : to;
  const count = rule.count ?? Infinity;
  const except = new Set(rule.except);
  const dates: DateString[] = [];

  const firstPeriod = Math.max(0, series.periodOf(from));
  const lastPeriod = series.periodOf(last);
  // Occurrences so far, counted from the start.
  let seen = count === Infinity ? 0 : series.countBefore(firstPeriod);
  for (let period = firstPeriod; period <= lastPeriod && seen < count; period++) {
    for (const date of series.datesIn(period)) {
      if (seen >= count || date > last) break;
      seen++;
      if (date >= from && !except.has(date)) dates.push(date);
    }
  }
  return dates;
}

// RFC 5545 weekday codes, Sunday first.
const WEEKDAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly'] as const;

function parseWholeNumber(part: string, value: string, min: number): number {
  const n = Number(value);
  if (!/^\d+$/.test(value) || n < min) {
    fail(`Invalid RRULE part "${part}=${value}", expected a whole number from ${min}`);
  }
  return n;
}

/**
 * Reads an iCalendar recurrence rule such as "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH", with
 * or without the "RRULE:" in front. Understands `FREQ` (daily to yearly), `INTERVAL`,
 * `COUNT`, `UNTIL` as a date (`YYYYMMDD`) and, for weekly rules, `BYDAY` with plain
 * weekday codes. Anything else throws, so a rule is never half understood.
 */
export function parseRRule(text: string): RecurrenceRule {
  const parts = new Map<string, string>();
  for (const part of text
    .trim()
    .replace(/^RRULE:/i, '')
    .split(';')) {
    if (part === '') continue;
    const [name, value = ''] = part.split('=');
    parts.set(name.toUpperCase(), value.toUpperCase());
  }

  const freq = parts.get('FREQ');
  if (freq === undefined) fail(`RRULE "${text}" has no FREQ`);
  const frequency = FREQUENCIES.find((f) => f === freq.toLowerCase());
  if (frequency === undefined) fail(`Unsupported RRULE frequency "${freq}"`);
  parts.delete('FREQ');

  const rule: RecurrenceRule = { frequency };
  for (const [name, value] of parts) {
    switch (name) {
      case 'INTERVAL':
        rule.interval = parseWholeNumber(name, value, 1);
        break;
      case 'COUNT':
        rule.count = parseWholeNumber(name, value, 1);
        break;
      case 'UNTIL':
        if (!/^\d{8}$/.test(value)) {
          fail(`Unsupported RRULE part "UNTIL=${value}", expected a date as YYYYMMDD`);
        }
        rule.until = `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;
        break;
      case 'BYDAY':
        if (frequency !== 'weekly') fail(`BYDAY is only supported with FREQ=WEEKLY`);
        rule.weekdays = value.split(',').map((code) => {
          const weekday = WEEKDAY_CODES.indexOf(code);
          if (weekday === -1) {
            fail(
              `Unsupported RRULE weekday "${code}", expected one of ${WEEKDAY_CODES.join(', ')}`
            );
          }
          return weekday;
        });
        break;
      default:
        fail(`Unsupported RRULE part "${name}"`);
    }
  }
  return rule;
}

/**
 * Writes a rule as an iCalendar recurrence rule, without the "RRULE:" in front.
 * `except` is not part of it: iCalendar keeps skipped dates in separate EXDATE lines.
 */
export function formatRRule(rule: RecurrenceRule): string {
  const parts = [`FREQ=${rule.frequency.toUpperCase()}`];
  if (rule.interval !== undefined && rule.interval !== 1) parts.push(`INTERVAL=${rule.interval}`);
  if (rule.frequency === 'weekly' && rule.weekdays?.length) {
    const codes = rule.weekdays.map(
      (weekday) => WEEKDAY_CODES[weekday] ?? fail(`Invalid weekday ${weekday}`)
    );
    parts.push(`BYDAY=${codes.join(',')}`);
  }
  if (rule.count !== undefined) parts.push(`COUNT=${rule.count}`);
  if (rule.until !== undefined) parts.push(`UNTIL=${rule.until.replace(/-/g, '')}`);
  return parts.join(';');
}
