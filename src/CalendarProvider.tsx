import * as React from 'react';

import { DateString, todayString } from './core/date';
import type { Selection, SelectionMode } from './core/selection';
import { useControllableState, useStableCallback } from './state';
import type { DayInfo } from './types';

export interface CalendarContextValue {
  date: DateString;
  setDate: (date: DateString) => void;
}

const CalendarContext = React.createContext<CalendarContextValue | null>(null);

export interface CalendarProviderProps {
  /** Controlled date. Leave out to let the provider keep it. */
  date?: DateString;
  /** @default today */
  defaultDate?: DateString;
  onDateChange?: (date: DateString) => void;
  children: React.ReactNode;
}

/**
 * Shares one date between everything inside it: a calendar, a `DayPager`, an
 * `AgendaList`, a `TimelineList`. Picking a day in one moves all the others, without
 * wiring `date` and `onDateChange` by hand.
 */
export function CalendarProvider({
  date: controlled,
  defaultDate,
  onDateChange,
  children,
}: CalendarProviderProps) {
  const [date, setDate] = useControllableState(
    controlled,
    () => defaultDate ?? todayString(),
    onDateChange
  );
  const value = React.useMemo(() => ({ date, setDate }), [date, setDate]);
  return <CalendarContext.Provider value={value}>{children}</CalendarContext.Provider>;
}

/** The shared date, or null outside a `CalendarProvider`. */
export function useCalendarContext(): CalendarContextValue | null {
  return React.useContext(CalendarContext);
}

/**
 * The date of a component that follows a provider: its own `date` prop wins, then the
 * provider's. `setDate` tells both the component's caller and the provider.
 */
export function useSharedDate(
  own: DateString | undefined,
  onChange: ((date: DateString) => void) | undefined
): [DateString | undefined, (date: DateString) => void] {
  const context = useCalendarContext();
  const setDate = useStableCallback((date: DateString) => {
    onChange?.(date);
    context?.setDate(date);
  });
  return [own ?? context?.date, setDate];
}

interface SelectionProps {
  selectionMode?: SelectionMode;
  selection?: Selection;
  defaultSelection?: Selection;
  onDayPress?: (day: DayInfo) => void;
}

/**
 * Inside a provider, a calendar that was told nothing about selection shows the shared
 * date as its selected day and moves it when a day is pressed. Any selection prop turns
 * this off: `selectionMode="none"` for a calendar that only follows the date.
 */
export function useProvidedSelection<P extends SelectionProps>(props: P): P {
  const context = useCalendarContext();
  const follows =
    context !== null &&
    props.selectionMode === undefined &&
    props.selection === undefined &&
    props.defaultSelection === undefined;
  const date = context?.date;
  const selection = React.useMemo(() => (date === undefined ? [] : [date]), [date]);
  const { onDayPress } = props;
  // Stable, so the pages of a calendar are not redrawn for a new function.
  const pressAndShare = useStableCallback((day: DayInfo) => {
    onDayPress?.(day);
    if (!day.isDisabled) context?.setDate(day.date);
  });
  if (!follows) return props;
  return { ...props, selectionMode: 'single', selection, onDayPress: pressAndShare };
}
