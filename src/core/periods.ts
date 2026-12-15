import type { ColorValue } from 'react-native';

import { DateString, addDays, diffDays } from './date';
import type { DateRange } from './selection';

export interface PeriodRange extends DateRange {
  color: ColorValue;
}

interface PeriodMark {
  color: ColorValue;
  position: 'start' | 'middle' | 'end' | 'single';
}

/**
 * Turns date ranges into the `periods` of each day they cover, ready to spread into
 * `days`. Every range keeps its own row, so overlapping ranges stack without jumping.
 */
export function periodMarks(
  ranges: readonly PeriodRange[]
): Record<DateString, { periods: PeriodMark[] }> {
  const marks: Record<DateString, { periods: PeriodMark[] }> = {};
  ranges.forEach((range, row) => {
    const length = diffDays(range.end, range.start);
    for (let i = 0; i <= length; i++) {
      const date = addDays(range.start, i);
      const day = marks[date] ?? { periods: [] };
      marks[date] = day;
      // Rows above this one that do not cover the day stay empty.
      while (day.periods.length < row)
        day.periods.push({ color: 'transparent', position: 'single' });
      day.periods.push({
        color: range.color,
        position: length === 0 ? 'single' : i === 0 ? 'start' : i === length ? 'end' : 'middle',
      });
    }
  });
  return marks;
}
