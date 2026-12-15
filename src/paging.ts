import {
  DateString,
  MonthString,
  addDays,
  addMonths,
  diffDays,
  diffMonths,
  firstOfMonth,
  monthOf,
  startOfWeek,
} from './core/date';
import { formatDate, formatMonth } from './core/locale';

// Pages are months or weeks. One "anchor" date names a page: any day inside it.

const SHORT_DAY = { month: 'short', day: 'numeric' } as const;

/** Moves an anchor date by whole pages: months in month mode, weeks in week mode. */
export function stepAnchor(mode: 'month' | 'week', anchor: DateString, pages: number): DateString {
  return mode === 'week'
    ? addDays(anchor, 7 * pages)
    : firstOfMonth(addMonths(monthOf(anchor), pages));
}

/** Pages from `from` to `to`: months in month mode, weeks in week mode. */
export function pagesBetween(
  mode: 'month' | 'week',
  from: DateString,
  to: DateString,
  firstDay: number
): number {
  return mode === 'week'
    ? Math.round(diffDays(startOfWeek(to, firstDay), startOfWeek(from, firstDay)) / 7)
    : diffMonths(monthOf(to), monthOf(from));
}

/** The anchor for a date or month given from outside: months snap to their first day. */
export function anchorFor(mode: 'month' | 'week', date: DateString | MonthString): DateString {
  const full = date.length === 7 ? firstOfMonth(date) : date;
  return mode === 'week' ? full : firstOfMonth(monthOf(full));
}

/** Row of the month grid that holds `date`, counted from 0. */
export function weekRowOf(date: DateString, firstDay: number): number {
  return Math.floor(diffDays(date, startOfWeek(firstOfMonth(monthOf(date)), firstDay)) / 7);
}

/**
 * The day to stand on after moving to `month`: the first candidate inside it (a selected
 * day, today), otherwise its first day. Decides which week a collapsed calendar shows.
 */
export function focusIn(
  month: MonthString,
  candidates: readonly (DateString | undefined)[]
): DateString {
  return candidates.find((d) => d !== undefined && monthOf(d) === month) ?? firstOfMonth(month);
}

/** Title of the visible page: the month, or the date range of the week. */
export function pageTitle(
  mode: 'month' | 'week',
  anchor: DateString,
  firstDay: number,
  locale?: string,
  monthFormat?: Intl.DateTimeFormatOptions
): string {
  if (mode === 'month') return formatMonth(monthOf(anchor), locale, monthFormat);
  const start = startOfWeek(anchor, firstDay);
  return `${formatDate(start, locale, SHORT_DAY)} – ${formatDate(addDays(start, 6), locale, SHORT_DAY)}`;
}
