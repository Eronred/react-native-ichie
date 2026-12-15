/**
 * Dates are plain 'YYYY-MM-DD' strings. All arithmetic runs on UTC day numbers,
 * so time zones and DST transitions can never shift a day.
 */
export type DateString = string;
/** 'YYYY-MM' */
export type MonthString = string;

const MS_PER_DAY = 86_400_000;

function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0');
}

export function toDateString(year: number, month: number, day: number): DateString {
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

export function parseDate(date: DateString): { year: number; month: number; day: number } {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  if (!Number.isInteger(year) || !(month >= 1 && month <= 12) || !(day >= 1 && day <= 31)) {
    throw new Error(`[ichie] Invalid date "${date}", expected YYYY-MM-DD`);
  }
  return { year, month, day };
}

function toDayNumber(date: DateString): number {
  const { year, month, day } = parseDate(date);
  return Math.round(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

function fromDayNumber(n: number): DateString {
  const d = new Date(n * MS_PER_DAY);
  return toDateString(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  try {
    return fromDayNumber(toDayNumber(date)) === date;
  } catch {
    return false;
  }
}

/** Today in the device's local time zone. */
export function todayString(now: Date = new Date()): DateString {
  return toDateString(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addDays(date: DateString, amount: number): DateString {
  return fromDayNumber(toDayNumber(date) + amount);
}

export function diffDays(a: DateString, b: DateString): number {
  return toDayNumber(a) - toDayNumber(b);
}

/** 0 = Sunday … 6 = Saturday */
export function weekdayOf(date: DateString): number {
  return (((toDayNumber(date) + 4) % 7) + 7) % 7; // 1970-01-01 was a Thursday
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function monthOf(date: DateString): MonthString {
  return date.slice(0, 7);
}

export function firstOfMonth(month: MonthString): DateString {
  return `${month.slice(0, 7)}-01`;
}

export function addMonths(month: MonthString, amount: number): MonthString {
  const year = Number(month.slice(0, 4));
  const m = Number(month.slice(5, 7));
  const total = year * 12 + (m - 1) + amount;
  return `${pad(Math.floor(total / 12), 4)}-${pad((((total % 12) + 12) % 12) + 1)}`;
}

/** Whole months from `b` to `a` (positive when `a` is later). */
export function diffMonths(a: MonthString, b: MonthString): number {
  return (
    (Number(a.slice(0, 4)) - Number(b.slice(0, 4))) * 12 +
    (Number(a.slice(5, 7)) - Number(b.slice(5, 7)))
  );
}

/** Start of the week containing `date`. `firstDay`: 0 = Sunday … 6 = Saturday. */
export function startOfWeek(date: DateString, firstDay = 1): DateString {
  const offset = (weekdayOf(date) - firstDay + 7) % 7;
  return addDays(date, -offset);
}

/** ISO 8601 week number, 1–53: weeks start on Monday and week 1 holds the first Thursday. */
export function weekNumberOf(date: DateString): number {
  const thursday = addDays(startOfWeek(date, 1), 3);
  const firstThursday = addDays(startOfWeek(`${thursday.slice(0, 4)}-01-04`, 1), 3);
  return diffDays(thursday, firstThursday) / 7 + 1;
}

export function isBetween(date: DateString, start: DateString, end: DateString): boolean {
  return date >= start && date <= end;
}
