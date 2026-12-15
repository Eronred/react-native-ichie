import { DateString, MonthString, todayString, weekdayOf } from './core/date';
import { GridDay, buildMonthFlow, buildMonthGrid, buildWeek } from './core/grid';
import { formatDate, weekdayName } from './core/locale';
import { Selection, SelectionMode, selectionStateOf } from './core/selection';
import { StyleResolver } from './style';
import type { CalendarTheme, DayData, DayInfo, ResolvedCellStyle } from './types';

export interface CellModel extends DayInfo {
  key: string;
  label: string;
  styleIndex: number;
  /** Outside day with `showOutsideDays={false}`: keeps its slot but draws nothing. */
  hidden: boolean;
  /** Disabled days are not pressable, unless they are only out of range and that is allowed. */
  pressable: boolean;
  /** Text above the label: `DayData.caption` or the weekday name; '' for none. */
  caption: string;
  accessibilityLabel: string;
}

export interface GridModel {
  cells: CellModel[];
  styles: ResolvedCellStyle[];
  rows: number;
  columns: number;
}

export interface GridModelInput {
  mode: 'month' | 'week';
  month: MonthString;
  date: DateString;
  firstDay: number;
  locale?: string;
  today?: DateString;
  minDate?: DateString;
  maxDate?: DateString;
  disabledByDefault?: boolean;
  disabledWeekdays?: readonly number[];
  showOutsideDays: boolean;
  fixedWeeks: boolean;
  columns?: number;
  allowSelectionOutOfRange?: boolean;
  selectionMode: SelectionMode;
  selection: Selection;
  days?: Readonly<Record<DateString, DayData>>;
  theme?: CalendarTheme;
  /** A ready arrangement of days instead of a month or a week; null leaves a slot empty. */
  grid?: { days: readonly (GridDay | null)[]; columns: number };
  /** Multiplies the text sizes of every cell. Default 1. */
  fontScale?: number;
}

function captionOf(
  data: DayData | undefined,
  style: ResolvedCellStyle,
  weekday: number,
  locale: string | undefined
): string {
  const caption = data?.caption ?? (style.showWeekday ? weekdayName(weekday, 'short', locale) : '');
  return style.captionTransform === 'uppercase' ? caption.toUpperCase() : caption;
}

/** A slot of the grid that holds no day. */
function emptySlot(index: number): CellModel {
  return {
    key: `empty-${index}`,
    date: '' as DateString,
    day: 0,
    weekday: 0,
    label: '',
    isToday: false,
    isOutside: true,
    isDisabled: true,
    selection: 'none',
    data: undefined,
    styleIndex: 0,
    hidden: true,
    pressable: false,
    caption: '',
    accessibilityLabel: '',
  };
}

/** Turns props into the flat list of cells that both renderers draw. Pure. */
export function buildGridModel(input: GridModelInput): GridModel {
  const today = input.today ?? todayString();
  const columns = input.grid?.columns ?? (input.mode === 'week' ? 7 : (input.columns ?? 7));
  const grid: readonly (GridDay | null)[] =
    input.grid?.days ??
    (input.mode === 'week'
      ? buildWeek(input.date, input.firstDay)
      : columns === 7
        ? buildMonthGrid(input.month, { firstDay: input.firstDay, fixedWeeks: input.fixedWeeks })
        : buildMonthFlow(input.month, columns));
  const resolver = new StyleResolver(input.theme, input.fontScale);

  const cells = grid.map((g, index): CellModel => {
    if (g === null) return emptySlot(index);
    const data = input.days?.[g.date];
    const weekday = weekdayOf(g.date);
    // An explicit `disabled` on the day wins over the calendar-wide defaults, but never over the range.
    const disabledByRule =
      input.disabledByDefault === true || input.disabledWeekdays?.includes(weekday) === true;
    const outOfRange =
      (input.minDate !== undefined && g.date < input.minDate) ||
      (input.maxDate !== undefined && g.date > input.maxDate);
    const disabledInRange = data?.disabled ?? disabledByRule;
    const isDisabled = disabledInRange || outOfRange;
    const hidden = g.outside && !input.showOutsideDays;
    const selection = hidden
      ? 'none'
      : selectionStateOf(input.selectionMode, input.selection, g.date);
    const isToday = g.date === today;
    const styleIndex = resolver.resolve(
      {
        isToday,
        isOutside: g.outside,
        isWeekend: weekday === 0 || weekday === 6,
        isDisabled,
        selection,
      },
      data
    );
    return {
      key: g.date,
      date: g.date,
      day: g.day,
      weekday,
      label: String(g.day),
      isToday,
      isOutside: g.outside,
      isDisabled,
      selection,
      data,
      styleIndex,
      hidden,
      pressable:
        !hidden && (!isDisabled || (!disabledInRange && input.allowSelectionOutOfRange === true)),
      caption: captionOf(data, resolver.styles[styleIndex], weekday, input.locale),
      accessibilityLabel: data?.accessibilityLabel ?? formatDate(g.date, input.locale),
    };
  });

  return { cells, styles: resolver.styles, rows: Math.ceil(cells.length / columns), columns };
}
