import * as React from 'react';

import {
  DateString,
  MonthString,
  firstOfMonth,
  monthOf,
  startOfWeek,
} from './core/date';
import { GridDay, MonthGridOptions, buildMonthGrid } from './core/grid';
import { Selection, SelectionMode, nextSelection } from './core/selection';
import { pageTitle, stepAnchor } from './paging';
import { useToday } from './today';
import type { CalendarProps } from './types';

export interface UseCalendarOptions {
  mode?: 'month' | 'week';
  /** Date whose month or week is shown first. Default: today. */
  initialDate?: DateString;
  today?: DateString;
  firstDay?: number;
  locale?: string;
  selectionMode?: SelectionMode;
  initialSelection?: Selection;
  monthFormat?: Intl.DateTimeFormatOptions;
}

export interface CalendarController {
  mode: 'month' | 'week';
  setMode: (mode: 'month' | 'week') => void;
  /** A date in the visible month or week. */
  date: DateString;
  month: MonthString;
  /** Formatted month, or the date range of the week. */
  title: string;
  /** Whether today is on the visible page. */
  showsToday: boolean;
  selection: Selection;
  setSelection: (selection: Selection) => void;
  previous: () => void;
  next: () => void;
  goTo: (date: DateString | MonthString) => void;
  goToToday: () => void;
  /** Spread into `<Calendar>`: `<Calendar {...calendar.props} swipeable />`. */
  props: Pick<
    CalendarProps,
    | 'mode'
    | 'date'
    | 'month'
    | 'today'
    | 'firstDay'
    | 'locale'
    | 'selectionMode'
    | 'selection'
    | 'onSelectionChange'
    | 'onMonthChange'
    | 'onDateChange'
  >;
}

/**
 * State for a calendar with your own header and buttons: which page is shown, the
 * selection, and the functions to move. Swipes on the calendar update it too.
 */
export function useCalendar(options: UseCalendarOptions = {}): CalendarController {
  const { firstDay = 1, locale, selectionMode = 'none', monthFormat } = options;
  const today = useToday(options.today);
  const [mode, setMode] = React.useState(options.mode ?? 'month');
  const [date, setDate] = React.useState(() => options.initialDate ?? today);
  const [selection, setSelection] = React.useState<Selection>(options.initialSelection ?? []);

  const goTo = React.useCallback(
    (target: DateString | MonthString) =>
      setDate(target.length === 7 ? firstOfMonth(target) : target),
    []
  );
  const previous = React.useCallback(() => setDate((d) => stepAnchor(mode, d, -1)), [mode]);
  const next = React.useCallback(() => setDate((d) => stepAnchor(mode, d, 1)), [mode]);
  const goToToday = React.useCallback(() => setDate(today), [today]);
  const onMonthChange = React.useCallback((m: MonthString) => setDate(firstOfMonth(m)), []);

  const month = monthOf(date);
  const showsToday =
    mode === 'week'
      ? startOfWeek(date, firstDay) === startOfWeek(today, firstDay)
      : month === monthOf(today);

  return {
    mode,
    setMode,
    date,
    month,
    title: pageTitle(mode, date, firstDay, locale, monthFormat),
    showsToday,
    selection,
    setSelection,
    previous,
    next,
    goTo,
    goToToday,
    props: {
      mode,
      date,
      month,
      today,
      firstDay,
      locale,
      selectionMode,
      selection,
      onSelectionChange: setSelection,
      onMonthChange,
      onDateChange: setDate,
    },
  };
}

/** Selection state with the calendar's own rules (single, multiple, range) for fully custom UIs. */
export function useSelection(mode: SelectionMode, initial: Selection = []) {
  const [selection, setSelection] = React.useState<Selection>(initial);
  const press = React.useCallback(
    (date: DateString) => setSelection((current) => nextSelection(mode, current, date)),
    [mode]
  );
  const clear = React.useCallback(() => setSelection([]), []);
  return { selection, setSelection, press, clear };
}

/** The days of a month in row order, for rendering a month entirely yourself. */
export function useMonthGrid(month: MonthString, options: MonthGridOptions = {}): GridDay[] {
  const { firstDay, fixedWeeks } = options;
  return React.useMemo(
    () => buildMonthGrid(month, { firstDay, fixedWeeks }),
    [month, firstDay, fixedWeeks]
  );
}
