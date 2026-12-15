import { DateString, parseDate, toDateString } from './date';

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

// Creating a formatter is slow on Hermes, so each zone gets one for good.
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/**
 * What the clocks of a zone show at an instant, as if it were a UTC time: epoch ms whose
 * UTC fields are the zone's wall time. Whole seconds.
 */
function wallClock(instant: Date | number, timeZone: string): number {
  const fields: Partial<Record<Intl.DateTimeFormatPartTypes, number>> = {};
  for (const part of formatterFor(timeZone).formatToParts(instant)) {
    fields[part.type] = Number(part.value);
  }
  const { year = 0, month = 1, day = 1, hour = 0, minute = 0, second = 0 } = fields;
  // Some engines write midnight as hour 24.
  return Date.UTC(year, month - 1, day, hour % 24, minute, second);
}

/** How far the zone is ahead of UTC at an instant, in ms. */
function offsetAt(instant: number, timeZone: string): number {
  return wallClock(instant, timeZone) - Math.floor(instant / 1000) * 1000;
}

/**
 * The calendar date at that instant in that zone (an IANA name such as 'Europe/Berlin').
 * Like everything here it throws a `RangeError` for a zone the device does not know.
 */
export function dateInTimeZone(instant: Date | number, timeZone: string): DateString {
  const wall = new Date(wallClock(instant, timeZone));
  return toDateString(wall.getUTCFullYear(), wall.getUTCMonth() + 1, wall.getUTCDate());
}

/** Minutes from midnight at that instant in that zone: the unit of a `Timeline`. */
export function minutesInTimeZone(instant: Date | number, timeZone: string): number {
  const wall = new Date(wallClock(instant, timeZone));
  return wall.getUTCHours() * 60 + wall.getUTCMinutes();
}

/** Today's date in that zone. */
export function todayIn(timeZone: string, now: Date | number = Date.now()): DateString {
  return dateInTimeZone(now, timeZone);
}

/**
 * The instant (epoch ms) at which the clocks of a zone show `minutes` from midnight on
 * `date`.
 *
 * Twice a year that is not one instant. When clocks go back, a wall time happens twice:
 * this is the first, earlier one. When clocks go forward, a wall time is skipped: this
 * is the instant that many minutes after the gap began, so 02:30 in a gap from 02:00 to
 * 03:00 is 03:30. Both are what `Date` and Temporal's "compatible" do.
 */
export function zonedInstant(date: DateString, minutes: number, timeZone: string): number {
  const { year, month, day } = parseDate(date);
  const wall = Date.UTC(year, month - 1, day) + minutes * MS_PER_MINUTE;
  // The offsets on either side of a change of clocks near this time, if there is one.
  const before = offsetAt(wall - MS_PER_DAY, timeZone);
  const after = offsetAt(wall + MS_PER_DAY, timeZone);
  if (before === after) return wall - before;
  // The old offset still holds: the time is before the change, or the first of two.
  if (offsetAt(wall - before, timeZone) === before) return wall - before;
  // The new offset holds: the time is after the change.
  if (offsetAt(wall - after, timeZone) === after) return wall - after;
  // Neither does: the time was skipped.
  return wall - before;
}
