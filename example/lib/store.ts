import * as React from 'react';
import { formatMinutes } from 'react-native-ichie';
import type { DayData, TimelineEvent, TimelineSlot } from 'react-native-ichie';

import { datesAround, seeded } from './data';
import {
  CALENDARS,
  CalendarEvent,
  CalendarName,
  formatRange,
  newEvent,
  seedEvents,
} from './events';

/**
 * The sample data of the whole example: one list of events and one mood per day. Every
 * page reads it and changes it, so an event added on one page is there on all of them.
 */
interface Data {
  events: readonly CalendarEvent[];
  /** Index into the moods of the Mood page, per day. */
  moods: Readonly<Record<string, number>>;
}

const MOOD_COUNT = 8;

function seed(): Data {
  const moods: Record<string, number> = {};
  for (const date of datesAround(120, 0)) moods[date] = Math.floor(seeded(date, 3) * MOOD_COUNT);
  return { events: seedEvents(), moods };
}

let data = seed();
const listeners = new Set<() => void>();

function update(next: Partial<Data>) {
  data = { ...data, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function useData(): Data {
  return React.useSyncExternalStore(
    subscribe,
    () => data,
    () => data
  );
}

const byStart = (a: CalendarEvent, b: CalendarEvent) => a.start - b.start || a.end - b.end;
const NONE: readonly CalendarEvent[] = [];

export type EventsByDate = ReadonlyMap<string, readonly CalendarEvent[]>;

/** Every event, grouped by day and in order, optionally of one calendar only. */
export function useEventsByDate(calendar: CalendarName | null = null): EventsByDate {
  const { events } = useData();
  return React.useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      if (calendar !== null && event.calendar !== calendar) continue;
      const day = map.get(event.date);
      if (day) day.push(event);
      else map.set(event.date, [event]);
    }
    map.forEach((day) => day.sort(byStart));
    return map;
  }, [events, calendar]);
}

export function eventsOn(byDate: EventsByDate, date: string): readonly CalendarEvent[] {
  return byDate.get(date) ?? NONE;
}

/** What the calendar draws on each day that has events: `mark` decides it from the events. */
export function useDayMarks(
  byDate: EventsByDate,
  mark: (events: readonly CalendarEvent[], date: string) => DayData | undefined
): Record<string, DayData> {
  return React.useMemo(() => {
    const days: Record<string, DayData> = {};
    byDate.forEach((events, date) => {
      const marked = mark(events, date);
      if (marked) days[date] = marked;
    });
    return days;
    // `mark` is a page's module-level function.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byDate]);
}

/** Share of a day's events that are done, 0–1. */
export function progressOf(events: readonly CalendarEvent[]): number {
  return events.length === 0 ? 0 : events.filter((e) => e.done).length / events.length;
}

export function useMoods(): Readonly<Record<string, number>> {
  return useData().moods;
}

/** Adds an event after the last one of its day, or at `time` when given. Returns it. */
export function addEvent(
  date: string,
  calendar?: CalendarName,
  time?: { start: number; end: number }
): CalendarEvent {
  const sameDay = data.events.filter((e) => e.date === date).sort(byStart);
  const event = { ...newEvent(date, sameDay, calendar), ...time };
  update({ events: [...data.events, event] });
  return event;
}

/** Puts an event at another time and, with `date`, on another day. */
export function moveEvent(id: string, to: { start: number; end: number; date?: string }) {
  update({
    events: data.events.map((e) =>
      e.id === id ? { ...e, start: to.start, end: to.end, date: to.date ?? e.date } : e
    ),
  });
}

export function removeEvent(id: string) {
  update({ events: data.events.filter((e) => e.id !== id) });
}

export function toggleEvent(id: string) {
  update({ events: data.events.map((e) => (e.id === id ? { ...e, done: !e.done } : e)) });
}

/** Every event as a box for `Timeline`, by day. */
export function useTimelineEvents(): Record<string, TimelineEvent[]> {
  const byDate = useEventsByDate();
  return React.useMemo(() => {
    const result: Record<string, TimelineEvent[]> = {};
    byDate.forEach((day, date) => {
      result[date] = day.map((e) => ({
        id: e.id,
        start: e.start,
        end: e.end,
        title: e.title,
        subtitle: formatRange(e),
        color: CALENDARS[e.calendar],
      }));
    });
    return result;
  }, [byDate]);
}

const formatSlot = (slot: TimelineSlot) =>
  `${formatMinutes(slot.start)}–${formatMinutes(slot.end)}`;

/**
 * What an editable timeline needs to change the sample data, and a line about the last
 * change, e.g. "Moved Deep work to 09:30–11:00".
 */
export function useTimelineEdits() {
  const [last, setLast] = React.useState('Long-press an event, or an empty spot');
  return {
    last,
    onEventChange: (event: TimelineEvent, change: TimelineSlot) => {
      moveEvent(event.id, change);
      setLast(`Moved ${event.title} to ${formatSlot(change)}`);
    },
    onEventCreate: (slot: TimelineSlot) => {
      if (slot.date === undefined) return;
      const event = addEvent(slot.date, 'Work', slot);
      setLast(`Added ${event.title} at ${formatSlot(slot)}`);
    },
  };
}

/** Sets the mood of a day, or removes it with `null`. */
export function setMood(date: string, mood: number | null) {
  const moods = { ...data.moods };
  if (mood === null) delete moods[date];
  else moods[date] = mood;
  update({ moods });
}

export function resetData() {
  update(seed());
}
