import type { ReactNode } from 'react';
import type { ColorValue, ImageRequireSource, StyleProp, TextStyle, ViewStyle } from 'react-native';

import type { DateString, MonthString } from './core/date';
import type { WeekdayFormat } from './core/locale';
import type { Selection, SelectionMode, SelectionState } from './core/selection';

/**
 * How one day cell is drawn. Every cell is a stack of layers, bottom to top:
 * periods → background shape → image → level fill → border → progress arc → outer ring →
 * label → lines → glyph → badge → dots.
 * The same description is drawn by CoreGraphics (iOS), Canvas (Android) and
 * the React fallback renderer.
 */
export interface CellStyle {
  /** Shape of the cell background. Default 'none'. */
  shape?: 'none' | 'circle' | 'roundedRect';
  /** Corner radius for 'roundedRect'. */
  cornerRadius?: number;
  /** Space between the cell bounds and the shape. */
  inset?: number;
  backgroundColor?: ColorValue;
  borderColor?: ColorValue;
  borderWidth?: number;
  /** Color of the level fill. Its height comes from `DayData.fill` (0–1), clipped to the shape. */
  fillColor?: ColorValue;
  /** Arc of `DayData.progress`, drawn just inside the shape, clockwise from the top. */
  progressColor?: ColorValue;
  /** The rest of the circle. Transparent for none. */
  progressTrackColor?: ColorValue;
  /** @default 3 */
  progressWidth?: number;
  /** Outer ring drawn around the shape, `ringGap` away from it. */
  ringColor?: ColorValue;
  ringWidth?: number;
  ringGap?: number;
  /** Day number. */
  textColor?: ColorValue;
  fontSize?: number;
  fontWeight?: '300' | '400' | '500' | '600' | '700' | '800' | '900';
  /**
   * A font the app ships, by the name a `Text` would use: a family, or the name it was
   * loaded under with expo-font. On iOS also 'ui-rounded', 'ui-serif' and 'ui-monospace':
   * the system font in that design.
   */
  fontFamily?: string;
  /** 'center' (default) or 'topLeft' (agenda-style cells with lines below the number). */
  labelAlign?: 'center' | 'topLeft';
  /** Draw the day number. Default true. */
  showLabel?: boolean;
  /** Text lines under the label (`DayData.lines`). */
  lineColor?: ColorValue;
  lineFontSize?: number;
  /** Default: `fontFamily`. For fonts that ship each weight under a name of its own. */
  lineFontFamily?: string;
  /** Default '600'. */
  lineFontWeight?: CellStyle['fontWeight'];
  /**
   * The colored bar before each line. Default true. Without it the lines follow
   * `labelAlign`, so they are centered under a centered day number.
   */
  showLineBar?: boolean;
  maxLines?: number;
  /** Size of `DayData.glyph` (emoji or short text drawn in the center). */
  glyphSize?: number;
  dotSize?: number;
  /** Space between dots. Negative values overlap them into a cluster. Default 2. */
  dotSpacing?: number;
  /** Distance of the dots above the bottom of the shape. Negative values put them below it. Default 4. */
  dotOffset?: number;
  /** Small text above the day number (`DayData.caption`, or the weekday with `showWeekday`). */
  captionColor?: ColorValue;
  captionFontSize?: number;
  /** Use the short weekday name as the caption of days that have none. Default false. */
  showWeekday?: boolean;
  captionTransform?: 'none' | 'uppercase';
  /** `DayData.badge`: a band of text across the bottom of the shape. */
  badgeColor?: ColorValue;
  badgeTextColor?: ColorValue;
  badgeFontSize?: number;
  /**
   * Height of the bands of `DayData.periods`. 0 (default) makes a band as tall as the
   * shape and draws it behind it; a small value stacks thin bars at the bottom of the cell.
   */
  periodHeight?: number;
  /** Opacity of the whole cell. */
  opacity?: number;
}

/** One band through a day. Neighbouring days with the same band join into a period. */
export interface DayPeriod {
  /** A transparent color keeps the slot empty, so the bands below it stay in their row. */
  color: ColorValue;
  /** Where the day sits in its period. Default 'single'. */
  position?: 'start' | 'middle' | 'end' | 'single';
}

export type ResolvedCellStyle = Required<Omit<CellStyle, 'fontFamily' | 'lineFontFamily'>> & {
  fontFamily: string | null;
  lineFontFamily: string | null;
};

/** Per-day content and overrides. Keep these small; put shared looks in `theme.variants`. */
export interface DayData {
  /** Name(s) of `theme.variants` entries applied to this day. */
  variant?: string | readonly string[];
  /** Level fill, 0–1 (progress, habit completion, …). */
  fill?: number;
  /** An arc around the day, 0–1: a goal reached, a day's completion. */
  progress?: number;
  /**
   * A picture filling the shape: a URL, a file path, or `require('./photo.png')`. Hide
   * the day number with `showLabel: false` in a variant if it should not sit on top.
   */
  image?: string | ImageRequireSource;
  /** Short text lines, e.g. event titles. */
  lines?: readonly (string | { text: string; color?: ColorValue })[];
  /** Emoji or short text drawn in the center of the cell instead of the day number. */
  glyph?: string;
  dots?: readonly ColorValue[];
  /** Small text above the day number. */
  caption?: string;
  /** Short text in a band across the bottom of the shape, e.g. "TODAY". */
  badge?: string;
  /** Bands that join with the neighbouring days into periods. See `periodMarks`. */
  periods?: readonly DayPeriod[];
  disabled?: boolean;
  accessibilityLabel?: string;
}

/**
 * Styles are merged in this order (later wins):
 * day → weekend → outside → variants → today → selection state → disabled
 */
export interface CalendarTheme {
  day?: CellStyle;
  weekend?: CellStyle;
  /** Days of the previous/next month. */
  outside?: CellStyle;
  today?: CellStyle;
  selected?: CellStyle;
  rangeStart?: CellStyle;
  rangeMiddle?: CellStyle;
  rangeEnd?: CellStyle;
  disabled?: CellStyle;
  variants?: Record<string, CellStyle>;
}

export interface DayInfo {
  date: DateString;
  /** Day of month */
  day: number;
  /** 0 = Sunday … 6 = Saturday */
  weekday: number;
  isToday: boolean;
  isOutside: boolean;
  isDisabled: boolean;
  selection: SelectionState;
  data: DayData | undefined;
}

export interface RenderDayInfo extends DayInfo {
  /** `DayData.caption`, or the weekday name with `showWeekday`. */
  caption: string;
  style: ResolvedCellStyle;
  width: number;
  height: number;
}

export interface WeekdayInfo {
  /** 0 = Sunday … 6 = Saturday */
  weekday: number;
  label: string;
  /** Set in week mode, where each column is one concrete date. */
  date?: DateString;
  isToday?: boolean;
}

export interface CalendarProps {
  /** 'month' shows a month grid, 'week' a single 7-day strip. Default 'month'. */
  mode?: 'month' | 'week';
  /**
   * The month to show ('YYYY-MM') in month mode. Defaults to the month of `date` or
   * today. It says where to go, it does not pin the calendar there: when it changes the
   * calendar follows, and swipes, arrows and the ref still turn pages on their own.
   * Listen with `onMonthChange`.
   */
  month?: MonthString;
  /**
   * The date whose week is shown in week mode. Defaults to today. Like `month`, it says
   * where to go; listen with `onDateChange`.
   */
  date?: DateString;
  /** 0 = Sunday … 6 = Saturday. Default 1 (Monday). */
  firstDay?: number;
  /** BCP 47 locale for weekday names and accessibility labels. Default: device locale. */
  locale?: string;
  /**
   * Override "today" (useful for tests and screenshots). Without it, today follows the
   * device: it changes at midnight and when the app is opened again.
   */
  today?: DateString;
  minDate?: DateString;
  maxDate?: DateString;
  /** Disable every day, except those with `disabled: false` in `days`. */
  disabledByDefault?: boolean;
  /** Weekdays that are disabled, 0 = Sunday … 6 = Saturday. */
  disabledWeekdays?: readonly number[];
  /** Show days of adjacent months. Default true. */
  showOutsideDays?: boolean;
  /** Always render 6 rows in month mode. */
  fixedWeeks?: boolean;
  /**
   * Days per row in month mode. Default 7. With any other number the month ignores
   * weekdays: its days simply flow in rows, without a weekday row or outside days.
   */
  columns?: number;
  /** A column with the ISO week number in front of each row (month and week mode, 7 columns). */
  showWeekNumbers?: boolean;
  weekNumberStyle?: StyleProp<TextStyle>;
  /** Days before `minDate` and after `maxDate` look disabled but can still be pressed. */
  allowSelectionOutOfRange?: boolean;
  selectionMode?: SelectionMode;
  /** Controlled selection. */
  selection?: Selection;
  defaultSelection?: Selection;
  onSelectionChange?: (selection: Selection) => void;
  /**
   * Long-press a day and drag over others to select them: a range in 'range' mode, every
   * day passed in 'multiple' mode, the day under the finger in 'single' mode.
   */
  dragToSelect?: boolean;
  /** A light tick when a day is pressed, dragged over, or the page changes. Default false. */
  haptics?: boolean;
  /**
   * A level fill or progress arc that changes on a day already shown springs to its new
   * value. Off while the system's "reduce motion" is on. Default true.
   */
  animated?: boolean;

  /** Per-day content, keyed by 'YYYY-MM-DD'. */
  days?: Readonly<Record<DateString, DayData>>;
  theme?: CalendarTheme;
  /** Row height in points, or 'square' to match the column width. Default 'square'. */
  cellHeight?: number | 'square';
  /** Space between cells. Default 0. */
  gap?: number;

  /** Show the weekday header row. Default true. */
  showWeekdays?: boolean;
  weekdayFormat?: WeekdayFormat;
  weekdayStyle?: StyleProp<TextStyle>;
  renderWeekday?: (info: WeekdayInfo) => ReactNode;

  /**
   * 'native' draws the whole grid in one native view, 'js' renders React views.
   * 'auto' (default) uses native unless the native view is unavailable.
   */
  renderer?: 'auto' | 'native' | 'js';
  /**
   * Custom content for a day. Return `null` to leave a day to the default drawing: with
   * the native renderer only the days you return something for are React views, laid
   * over the grid. They take no touches; use `onDayPress`.
   */
  renderDay?: (info: RenderDayInfo) => ReactNode;

  onDayPress?: (info: DayInfo) => void;
  onDayLongPress?: (info: DayInfo) => void;

  /** Swipe horizontally between months (or weeks in week mode). */
  swipeable?: boolean;
  /**
   * Header with a title and previous/next arrows. `true` for the built-in one, an object
   * to adjust the built-in one, or a function to render your own from the same
   * information. Default: no header.
   */
  header?: boolean | CalendarHeaderOptions | ((info: CalendarHeaderInfo) => ReactNode);
  /** The visible month changed by a swipe, an arrow or the ref (month mode). */
  onMonthChange?: (month: MonthString) => void;
  /** The visible week changed by a swipe, an arrow or the ref (week mode). A date in the new week. */
  onDateChange?: (date: DateString) => void;

  /**
   * Width in points, when the parent already knows it. Skips the measuring pass, so the
   * grid is drawn on the first frame (used by `CalendarList` for recycled months).
   */
  width?: number;
  style?: StyleProp<ViewStyle>;
}

/** Adjustments to the built-in header. */
export interface CalendarHeaderOptions {
  /** Laid over the title's own style, for its font, size or color. */
  titleStyle?: StyleProp<TextStyle>;
  /** Title format in month mode. Default `{ month: 'long', year: 'numeric' }`. */
  monthFormat?: Intl.DateTimeFormatOptions;
  /** Previous and next arrows. Default true. */
  showArrows?: boolean;
  renderArrow?: (direction: 'previous' | 'next') => ReactNode;
  /** Shows an activity indicator next to the title. */
  loading?: boolean;
}

export interface CalendarHeaderInfo {
  mode: 'month' | 'week';
  /** Visible month, or the month of the first day of the visible week. */
  month: MonthString;
  /** A date in the visible month or week. */
  date: DateString;
  /** Formatted month, or the date range of the week. */
  title: string;
  previous: () => void;
  next: () => void;
}

export interface CalendarRef {
  previous(): void;
  next(): void;
  /** Show the month or week containing `date` ('YYYY-MM-DD' or 'YYYY-MM'). */
  goTo(date: DateString | MonthString): void;
}

export interface ExpandableCalendarProps extends Omit<
  CalendarProps,
  'mode' | 'month' | 'swipeable' | 'columns'
> {
  /** Month shown (true) or week shown (false). Leave out to let the calendar keep it. */
  expanded?: boolean;
  /** @default false */
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Open and close by dragging. Default true. When false, the knob and the ref still work. */
  panEnabled?: boolean;
  /** The knob under the calendar. Default true. */
  showKnob?: boolean;
  renderKnob?: (expanded: boolean) => React.ReactNode;
  /** Go back to the week after a day is picked in the month. */
  closeOnDayPress?: boolean;
}

export interface ExpandableCalendarRef extends CalendarRef {
  expand(): void;
  collapse(): void;
  toggle(): void;
}

export interface CalendarListProps extends Omit<
  CalendarProps,
  | 'mode'
  | 'month'
  | 'date'
  | 'width'
  | 'style'
  | 'renderWeekday'
  | 'swipeable'
  | 'header'
  | 'onMonthChange'
  | 'onDateChange'
  | 'columns'
> {
  /** Month shown first ('YYYY-MM'). Defaults to the month of `today`. */
  initialMonth?: MonthString;
  /** How many months can be scrolled to before / after `initialMonth`. Default 600 (50 years) each. */
  pastMonths?: number;
  futureMonths?: number;
  /** Height reserved for each month's header. Default 44. Use 0 for no header. */
  monthHeaderHeight?: number;
  /** Custom month header. It must fit in `monthHeaderHeight`. */
  renderMonthHeader?: (month: MonthString) => ReactNode;
  /** Space below each month. Default 16. */
  monthSpacing?: number;
  /** Months side by side, scrolled sideways. Each month is as wide as the list. */
  horizontal?: boolean;
  /** Stop on a month after each swipe (with `horizontal`). */
  pagingEnabled?: boolean;
  renderWeekday?: (info: WeekdayInfo) => ReactNode;
  /** Called when a different month becomes the topmost one that is mostly visible. */
  onVisibleMonthChange?: (month: MonthString) => void;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export interface CalendarListRef {
  scrollToMonth(month: MonthString, animated?: boolean): void;
}

export interface DayPagerProps {
  /** The day shown. The pager follows it when it changes; default today. */
  date?: DateString;
  /** A swipe settled on another day. */
  onDateChange?: (date: DateString) => void;
  /** The content of one day. It fills the page: a scroll view inside it scrolls vertically. */
  renderPage: (date: DateString) => ReactNode;
  /** Known width skips the first measuring pass. */
  width?: number;
  /** The pager fills its parent (`flex: 1`) unless this says otherwise. */
  style?: StyleProp<ViewStyle>;
}
