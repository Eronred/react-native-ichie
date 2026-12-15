import {
  DateString,
  MonthString,
  addDays,
  daysInMonth,
  diffDays,
  firstOfMonth,
  monthOf,
  startOfWeek,
} from './date';

export interface GridDay {
  date: DateString;
  /** Day of month, 1–31 */
  day: number;
  /** Column index, 0–6 */
  column: number;
  /** True when the day belongs to the previous/next month (month mode only). */
  outside: boolean;
}

export interface MonthGridOptions {
  firstDay?: number;
  /** Always produce 6 rows so every month has the same height. */
  fixedWeeks?: boolean;
}

function makeDays(start: DateString, count: number, month: MonthString | null): GridDay[] {
  const days: GridDay[] = new Array(count);
  let date = start;
  for (let i = 0; i < count; i++) {
    days[i] = {
      date,
      day: Number(date.slice(8, 10)),
      column: i % 7,
      outside: month !== null && monthOf(date) !== month,
    };
    date = addDays(date, 1);
  }
  return days;
}

/** Number of week rows a month occupies (4–6), without building the grid. */
export function monthRowCount(month: MonthString, options: MonthGridOptions = {}): number {
  const { firstDay = 1, fixedWeeks = false } = options;
  if (fixedWeeks) return 6;
  const first = firstOfMonth(month);
  const lead = diffDays(first, startOfWeek(first, firstDay));
  return Math.ceil((lead + daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5, 7)))) / 7);
}

/** All days shown for a month, in row order, always a multiple of 7. */
export function buildMonthGrid(month: MonthString, options: MonthGridOptions = {}): GridDay[] {
  const { firstDay = 1 } = options;
  const start = startOfWeek(firstOfMonth(month), firstDay);
  return makeDays(start, monthRowCount(month, options) * 7, month.slice(0, 7));
}

/** The days of a month alone, in order: for layouts that ignore weekdays. */
export function buildMonthFlow(month: MonthString, columns: number): GridDay[] {
  const count = daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5, 7)));
  return makeDays(firstOfMonth(month), count, month.slice(0, 7)).map((day, i) => ({
    ...day,
    column: i % columns,
  }));
}

/** Rows of a month: weeks with 7 columns, otherwise its days divided over the columns. */
export function monthRows(
  month: MonthString,
  options: MonthGridOptions & { columns?: number }
): number {
  const { columns = 7 } = options;
  if (columns === 7) return monthRowCount(month, options);
  return Math.ceil(daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5, 7))) / columns);
}

/** The 7 days of the week containing `date`. */
export function buildWeek(date: DateString, firstDay = 1): GridDay[] {
  return makeDays(startOfWeek(date, firstDay), 7, null);
}

/** A whole year as one grid: months side by side, each under rows left free for its title. */
export interface YearGrid {
  /** Row by row; null where nothing is drawn (between months, title rows, other months' days). */
  days: (GridDay | null)[];
  columns: number;
  /** Where each month's title goes: the first of its `titleRows`, and its first column. */
  titles: { month: MonthString; row: number; column: number }[];
}

export interface YearGridOptions {
  firstDay?: number;
  /** @default 3 */
  monthsPerRow?: number;
  /** Rows left free above each month. Default 2. */
  titleRows?: number;
}

const YEAR_WEEK_ROWS = 6;

export function buildYearGrid(year: number, options: YearGridOptions = {}): YearGrid {
  const { firstDay = 1, monthsPerRow = 3, titleRows = 2 } = options;
  // Seven days per month and one free column between months.
  const columns = monthsPerRow * 8 - 1;
  const bandRows = titleRows + YEAR_WEEK_ROWS;
  const bands = Math.ceil(12 / monthsPerRow);
  const days: (GridDay | null)[] = new Array(bands * bandRows * columns).fill(null);
  const titles: YearGrid['titles'] = [];
  for (let m = 0; m < 12; m++) {
    const month = `${year}-${String(m + 1).padStart(2, '0')}` as MonthString;
    const row = Math.floor(m / monthsPerRow) * bandRows;
    const column = (m % monthsPerRow) * 8;
    titles.push({ month, row, column });
    buildMonthGrid(month, { firstDay, fixedWeeks: true }).forEach((day, i) => {
      if (day.outside) return;
      const r = row + titleRows + Math.floor(i / 7);
      days[r * columns + column + (i % 7)] = day;
    });
  }
  return { days, columns, titles };
}
