// Components
export { Calendar } from './Calendar';
export { CalendarHeader } from './CalendarHeader';
export type { CalendarHeaderProps } from './CalendarHeader';
export { ExpandableCalendar } from './ExpandableCalendar';
export { CalendarList } from './CalendarList';
export { YearView } from './YearView';
export type { YearViewProps } from './YearView';
export { DayPager } from './DayPager';
export { DatePicker, DatePickerModal } from './DatePicker';
export type { DatePickerProps, DatePickerModalProps } from './DatePicker';
export { Timeline } from './Timeline';
export type { TimelineProps } from './Timeline';
export type { TimelineEventAppearance } from './TimelineEventBox';
export { TimelineList } from './TimelineList';
export type { TimelineListProps } from './TimelineList';
export { AgendaList } from './AgendaList';
export type { AgendaListProps, AgendaSection } from './AgendaList';
export { Agenda } from './Agenda';
export type { AgendaProps } from './Agenda';
export type {
  CalendarProps,
  CalendarRef,
  CalendarHeaderOptions,
  CalendarHeaderInfo,
  ExpandableCalendarProps,
  ExpandableCalendarRef,
  CalendarListProps,
  CalendarListRef,
  DayPagerProps,
  DayData,
  DayPeriod,
  DayInfo,
  RenderDayInfo,
  WeekdayInfo,
} from './types';

// Shared date, hooks
export { CalendarProvider, useCalendarContext } from './CalendarProvider';
export type { CalendarProviderProps, CalendarContextValue } from './CalendarProvider';
export { useCalendar, useSelection, useMonthGrid } from './hooks';
export type { UseCalendarOptions, CalendarController } from './hooks';
export { useToday } from './today';

// Look
export {
  CalendarThemeProvider,
  useCalendarAppearance,
  composeThemes,
  paletteTheme,
  LIGHT_PALETTE,
  DARK_PALETTE,
} from './theme';
export type { CalendarThemeProviderProps, CalendarPalette, CalendarAppearance } from './theme';
export type { CellStyle, ResolvedCellStyle, CalendarTheme } from './types';
export { animateNextLayout } from './motion';
export { haptic } from './haptics';

// Dates ('YYYY-MM-DD' and 'YYYY-MM' strings)
export {
  toDateString,
  parseDate,
  isValidDate,
  todayString,
  addDays,
  diffDays,
  weekdayOf,
  daysInMonth,
  monthOf,
  firstOfMonth,
  addMonths,
  diffMonths,
  startOfWeek,
  weekNumberOf,
  isBetween,
} from './core/date';
export type { DateString, MonthString } from './core/date';
export { dateInTimeZone, minutesInTimeZone, todayIn, zonedInstant } from './core/timezone';

// Locale
export {
  LocaleConfig,
  registerLocale,
  setDefaultLocale,
  weekdayName,
  weekdayNames,
  formatMonth,
  formatDate,
} from './core/locale';
export type { LocaleNames, WeekdayFormat } from './core/locale';

// Selection and ranges
export { selectionRange, rangeSelection } from './core/selection';
export type { Selection, SelectionMode, SelectionState, DateRange } from './core/selection';
export { periodMarks } from './core/periods';
export type { PeriodRange } from './core/periods';

// Headless building blocks
export { buildMonthGrid, buildWeek } from './core/grid';
export type { GridDay, MonthGridOptions } from './core/grid';
export {
  layoutTimeline,
  layoutAllDay,
  snapMinutes,
  moveEvent,
  resizeEvent,
  formatMinutes,
} from './core/timeline';
export type {
  TimelineEvent,
  TimelineBox,
  TimelineRange,
  TimelineSlot,
  TimelineColumn,
  AllDayEvent,
  AllDayBar,
  AllDayLayout,
} from './core/timeline';
export { expandRecurrence, parseRRule, formatRRule } from './core/recurrence';
export type { RecurrenceRule, RecurrenceOptions } from './core/recurrence';
