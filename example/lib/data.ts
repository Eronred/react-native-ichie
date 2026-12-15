import { addDays, diffDays } from 'react-native-ichie';

// A fixed "today" keeps the examples stable; drop the `today` props in a real app.
export const TODAY = '2026-07-17';
export const MONTH = '2026-07';

/** Stable pseudo-random 0–1 for a date, so every week and month has something to show. */
export function seeded(date: string, salt = 0): number {
  const x = Math.sin((diffDays(date, '2026-01-01') + salt * 31) * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** Every day from `before` days ago to `after` days ahead of today. */
export function datesAround(before: number, after: number): string[] {
  return Array.from({ length: before + after + 1 }, (_, i) => addDays(TODAY, i - before));
}
