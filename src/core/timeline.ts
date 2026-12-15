import type { DateString } from './date';

/** An event on a day's timeline. Times are minutes from midnight. */
export interface TimelineEvent {
  id: string;
  start: number;
  end: number;
  title: string;
  subtitle?: string;
  color?: string;
}

export interface TimelineBox<T extends TimelineEvent = TimelineEvent> {
  event: T;
  /** Column inside its group of overlapping events, from 0. */
  column: number;
  /** Columns in that group: the event is `1 / columns` of the width. */
  columns: number;
}

// Shorter events are laid out as if they were this long, so they stay readable.
const MIN_MINUTES = 15;

/**
 * Places events side by side where they overlap. Events that touch through a chain of
 * overlaps form a group; a group is as many columns wide as it needs, and each event
 * takes the first column that is free. Pure.
 */
export function layoutTimeline<T extends TimelineEvent>(events: readonly T[]): TimelineBox<T>[] {
  const sorted = [...events].sort((a, b) => a.start - b.start || b.end - a.end);
  const boxes: TimelineBox<T>[] = [];
  let group: TimelineBox<T>[] = [];
  // End of the last event in each column of the current group.
  let columnEnds: number[] = [];
  let groupEnd = -Infinity;

  const closeGroup = () => {
    for (const box of group) box.columns = columnEnds.length;
    group = [];
    columnEnds = [];
  };

  for (const event of sorted) {
    const end = Math.max(event.end, event.start + MIN_MINUTES);
    if (event.start >= groupEnd) closeGroup();
    let column = columnEnds.findIndex((columnEnd) => columnEnd <= event.start);
    if (column === -1) column = columnEnds.length;
    columnEnds[column] = end;
    groupEnd = Math.max(groupEnd, end);
    const box = { event, column, columns: 1 };
    group.push(box);
    boxes.push(box);
  }
  closeGroup();
  return boxes;
}

/** "09:00" or "9 AM" for an hour of the day. */
export function formatHour(hour: number, hour12 = false): string {
  if (!hour12) return `${String(hour % 24).padStart(2, '0')}:00`;
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h} ${hour % 24 < 12 ? 'AM' : 'PM'}`;
}

/** "09:15" or "9:15 AM" for minutes from midnight. */
export function formatMinutes(minutes: number, hour12 = false): string {
  const hour = Math.floor(minutes / 60);
  const minute = String(minutes % 60).padStart(2, '0');
  if (!hour12) return `${String(hour % 24).padStart(2, '0')}:${minute}`;
  return `${hour % 12 === 0 ? 12 : hour % 12}:${minute} ${hour % 24 < 12 ? 'AM' : 'PM'}`;
}

/** A stretch of a day, in minutes from midnight. */
export interface TimelineRange {
  start: number;
  end: number;
}

/** Where an event was put, or where a new one is asked for. */
export interface TimelineSlot extends TimelineRange {
  /** The day of the column. Left out by a timeline that was given no dates. */
  date?: DateString;
}

/** The events of one day of a timeline that shows several. */
export interface TimelineColumn<T extends TimelineEvent = TimelineEvent> {
  date: DateString;
  events: readonly T[];
}

/** Rounds minutes to the nearest multiple of `step`. */
export function snapMinutes(minutes: number, step: number): number {
  return step > 0 ? Math.round(minutes / step) * step : Math.round(minutes);
}

/**
 * An event dragged by `delta` minutes: it keeps its length, starts on a multiple of
 * `snap` and stays inside `bounds`. A drag of less than half a step changes nothing.
 */
export function moveEvent(
  event: TimelineRange,
  delta: number,
  bounds: TimelineRange,
  snap: number
): TimelineRange {
  const length = event.end - event.start;
  if (snapMinutes(delta, snap) === 0) return { start: event.start, end: event.end };
  const latest = Math.max(bounds.start, bounds.end - length);
  const start = Math.min(Math.max(snapMinutes(event.start + delta, snap), bounds.start), latest);
  return { start, end: start + length };
}

/**
 * An event with one edge dragged by `delta` minutes. The edge lands on a multiple of
 * `snap` and inside `bounds`, and the event is never shorter than `minDuration`. A drag
 * of less than half a step changes nothing.
 */
export function resizeEvent(
  event: TimelineRange,
  edge: 'start' | 'end',
  delta: number,
  bounds: TimelineRange,
  snap: number,
  minDuration: number
): TimelineRange {
  const { start, end } = event;
  if (snapMinutes(delta, snap) === 0) return { start, end };
  if (edge === 'start') {
    const moved = Math.max(snapMinutes(start + delta, snap), bounds.start);
    return { start: Math.min(moved, end - minDuration), end };
  }
  const moved = Math.min(snapMinutes(end + delta, snap), bounds.end);
  return { start, end: Math.max(moved, start + minDuration) };
}

/**
 * The slot for a new event of `duration` minutes at a point of the day: it starts on
 * the multiple of `snap` at or before the point, and stays inside `bounds`.
 */
export function slotAt(
  minutes: number,
  duration: number,
  bounds: TimelineRange,
  snap: number
): TimelineRange {
  const snapped = snap > 0 ? Math.floor(minutes / snap) * snap : Math.floor(minutes);
  const latest = Math.max(bounds.start, bounds.end - duration);
  const start = Math.min(Math.max(snapped, bounds.start), latest);
  return { start, end: start + duration };
}

/** An event without hours, drawn in the strip above the hours. */
export interface AllDayEvent {
  id: string;
  title: string;
  color?: string;
  /** First and last day, both included. `end` defaults to `start`. */
  start?: DateString;
  end?: DateString;
}

export interface AllDayBar<E extends AllDayEvent = AllDayEvent> {
  event: E;
  /** Row in the strip, from 0. */
  row: number;
  /** First column covered and the number of columns covered. */
  column: number;
  span: number;
}

export interface AllDayLayout<E extends AllDayEvent = AllDayEvent> {
  /** The bars that fit. */
  bars: AllDayBar<E>[];
  /** Rows the strip needs, the row of "+N" labels included. */
  rows: number;
  /** Per column, the events that did not fit: the "+N" of that column. */
  more: number[];
}

/**
 * Stacks all-day events over the columns of a timeline: each becomes a bar across the
 * days it covers, in the first row that is free. An event without `start`, and any
 * event in a column without a date, is on every day. With more than `maxRows` rows the
 * last row is given up for the counts in `more`. Pure.
 */
export function layoutAllDay<E extends AllDayEvent>(
  events: readonly E[],
  dates: readonly (DateString | undefined)[],
  maxRows = Infinity
): AllDayLayout<E> {
  const placed: AllDayBar<E>[] = [];
  for (const event of events) {
    const { start } = event;
    const covers = (date: DateString | undefined) =>
      date === undefined || start === undefined || (date >= start && date <= (event.end ?? start));
    const column = dates.findIndex(covers);
    if (column === -1) continue;
    let span = 1;
    while (column + span < dates.length && covers(dates[column + span])) span++;
    placed.push({ event, row: 0, column, span });
  }
  // Longer bars first, so they end up at the top.
  placed.sort((a, b) => a.column - b.column || b.span - a.span);

  // The first free column of each row.
  const rowEnds: number[] = [];
  for (const bar of placed) {
    let row = rowEnds.findIndex((free) => free <= bar.column);
    if (row === -1) row = rowEnds.length;
    rowEnds[row] = bar.column + bar.span;
    bar.row = row;
  }

  const more = dates.map(() => 0);
  if (rowEnds.length <= maxRows) return { bars: placed, rows: rowEnds.length, more };
  const bars = placed.filter((bar) => {
    if (bar.row < maxRows - 1) return true;
    for (let i = bar.column; i < bar.column + bar.span; i++) more[i]++;
    return false;
  });
  return { bars, rows: maxRows, more };
}
