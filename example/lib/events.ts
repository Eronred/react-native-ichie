import type { SFSymbol } from 'expo-symbols';
import { diffDays } from 'react-native-ichie';

import { TODAY, datesAround, seeded } from './data';

export const CALENDARS = {
  'Daily life': '#ee8a82',
  Work: '#6b9bd1',
  Home: '#7db55f',
  School: '#e3b341',
} as const;
export type CalendarName = keyof typeof CALENDARS;
export const CALENDAR_NAMES = Object.keys(CALENDARS) as CalendarName[];

export interface CalendarEvent {
  id: string;
  date: string;
  /** Minutes from midnight. */
  start: number;
  end: number;
  title: string;
  calendar: CalendarName;
  icon: SFSymbol;
  /** Shown where SF Symbols do not exist. */
  glyph: string;
  repeats?: boolean;
  /** Number of sub-tasks, shown as "0/3". */
  steps?: number;
  done: boolean;
}

type Template = Omit<CalendarEvent, 'id' | 'date' | 'done'>;

const TEMPLATES: readonly Template[] = [
  {
    start: 480,
    end: 480,
    title: 'Wake up',
    calendar: 'Daily life',
    icon: 'alarm.fill',
    glyph: '⏰',
    repeats: true,
  },
  {
    start: 480,
    end: 510,
    title: 'Plan the day',
    calendar: 'Work',
    icon: 'sun.max.fill',
    glyph: '☀',
    repeats: true,
    steps: 3,
  },
  {
    start: 510,
    end: 540,
    title: 'Walk the dog',
    calendar: 'Home',
    icon: 'pawprint.fill',
    glyph: '🐾',
    repeats: true,
  },
  {
    start: 570,
    end: 615,
    title: 'Coffee with Sam',
    calendar: 'Daily life',
    icon: 'cup.and.saucer.fill',
    glyph: '☕',
  },
  {
    start: 615,
    end: 705,
    title: 'Deep work',
    calendar: 'Work',
    icon: 'laptopcomputer',
    glyph: '💻',
  },
  {
    start: 750,
    end: 810,
    title: 'Essay draft',
    calendar: 'School',
    icon: 'book.fill',
    glyph: '📖',
  },
  {
    start: 900,
    end: 960,
    title: 'Fix the shelf',
    calendar: 'Home',
    icon: 'hammer.fill',
    glyph: '🔨',
  },
];

// What "+" adds, one after the other.
const ADDED: readonly Pick<Template, 'title' | 'icon' | 'glyph'>[] = [
  { title: 'Water the plants', icon: 'leaf.fill', glyph: '🌿' },
  { title: 'Buy groceries', icon: 'cart.fill', glyph: '🛒' },
  { title: 'Read a chapter', icon: 'book.fill', glyph: '📖' },
  { title: 'Stretch', icon: 'figure.walk', glyph: '🚶' },
];

// The days before today that are complete, so the streak starts at a round number.
const STREAK_DAYS = 11;

/** The sample events every page starts from: the same ones on every launch. */
export function seedEvents(): CalendarEvent[] {
  return datesAround(120, 120).flatMap((date) => {
    const age = diffDays(TODAY, date);
    return TEMPLATES.filter((_, i) => i < 3 || date === TODAY || seeded(date, i + 1) > 0.4).map(
      (template, i) => ({
        ...template,
        id: `${date}-${i}`,
        date,
        done:
          age > STREAK_DAYS
            ? // The day just before the streak is a miss, so the streak has a start.
              age > STREAK_DAYS + 1 && seeded(date, i + 11) > 0.45
            : age > 0 || (age === 0 && template.end <= 510),
      })
    );
  });
}

let created = 0;

/** A new half-hour event after the last one of its day. */
export function newEvent(
  date: string,
  after: readonly CalendarEvent[],
  calendar: CalendarName = 'Daily life'
): CalendarEvent {
  const start = Math.min(1380, (after[after.length - 1]?.end ?? 450) + 30);
  const n = created++;
  return {
    ...ADDED[n % ADDED.length],
    id: `${date}-new-${n}`,
    date,
    start,
    end: start + 30,
    calendar,
    done: false,
  };
}

export function formatTime(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} hr` : `${h} hr, ${m} min`;
}

/** "08:00 – 08:30 (30 min)", or the time alone for an event without a length. */
export function formatRange(event: CalendarEvent): string {
  const minutes = event.end - event.start;
  return minutes === 0
    ? formatTime(event.start)
    : `${formatTime(event.start)} – ${formatTime(event.end)} (${formatDuration(minutes)})`;
}
