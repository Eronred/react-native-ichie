import * as React from 'react';
import { View } from 'react-native';

import { CalendarGrid, WeekdayRow, useWeekdays } from './CalendarGrid';
import { PageHeader } from './CalendarHeader';
import { useProvidedSelection, useSharedDate } from './CalendarProvider';
import { Pager } from './Pager';
import { DateString, MonthString, firstOfMonth, monthOf } from './core/date';
import { haptic } from './haptics';
import { anchorFor, stepAnchor } from './paging';
import { EMPTY_SELECTION, useControllableState, useRequestedState, useWidth } from './state';
import { useToday } from './today';
import type { CalendarProps, CalendarRef } from './types';

/**
 * A month or a week, drawn in one native view. Optional on top of the grid: swiping
 * between pages (`swipeable`), a header with arrows (`header`), and a ref to navigate.
 */
export const Calendar = React.forwardRef<CalendarRef, CalendarProps>(
  function Calendar(ownProps, ref) {
    const props = useProvidedSelection(ownProps);
    const [sharedDate] = useSharedDate(props.date, undefined);
    const {
      swipeable = false,
      header = false,
      onMonthChange,
      onDateChange,
      style,
      width: widthProp,
      selection: controlledSelection,
      defaultSelection,
      onSelectionChange,
      ...rest
    } = props;
    const {
      mode = 'month',
      firstDay = 1,
      locale,
      gap = 0,
      showWeekdays = true,
      weekdayFormat = 'short',
      columns = 7,
    } = rest;

    // Read here, so every page agrees on "today". It moves at midnight; the page first
    // shown does not.
    const today = useToday(props.today);
    const [initial] = React.useState(today);

    // One anchor date drives both modes: its month, or its week.
    const requested =
      mode === 'week'
        ? (sharedDate ?? initial)
        : props.month !== undefined
          ? firstOfMonth(props.month)
          : (sharedDate ?? initial);
    const [anchor, setAnchor] = useRequestedState(requested);

    // Plain functions of this render: they are cheap, and the pager keeps the latest one in a ref.
    const goToAnchor = (target: DateString) => {
      if (target === anchor) return;
      setAnchor(target);
      if (rest.haptics) haptic();
      if (mode === 'week') onDateChange?.(target);
      else if (monthOf(target) !== monthOf(anchor)) onMonthChange?.(monthOf(target));
    };
    const previous = () => goToAnchor(stepAnchor(mode, anchor, -1));
    const next = () => goToAnchor(stepAnchor(mode, anchor, 1));
    React.useImperativeHandle(ref, () => ({
      previous,
      next,
      goTo: (date: DateString | MonthString) => goToAnchor(anchorFor(mode, date)),
    }));

    const [selection, handleSelectionChange] = useControllableState(
      controlledSelection,
      defaultSelection ?? EMPTY_SELECTION,
      onSelectionChange
    );
    const [width, onLayout] = useWidth(widthProp);

    const gridProps = {
      ...rest,
      mode,
      today,
      date: anchor,
      month: monthOf(anchor),
      selection,
      onSelectionChange: handleSelectionChange,
    };

    const monthWeekdays = useWeekdays(firstDay, weekdayFormat, locale);

    return (
      <View style={style} onLayout={onLayout}>
        <PageHeader
          header={header}
          mode={mode}
          anchor={anchor}
          firstDay={firstDay}
          locale={locale}
          previous={previous}
          next={next}
        />
        {swipeable ? (
          <>
            {mode === 'month' && showWeekdays && columns === 7 && (
              <WeekdayRow
                days={monthWeekdays}
                gap={gap}
                weekdayStyle={rest.weekdayStyle}
                renderWeekday={rest.renderWeekday}
                showWeekNumbers={rest.showWeekNumbers}
              />
            )}
            {width > 0 && (
              // A month pager cannot become a week pager: the pages are different things.
              <Pager
                key={mode}
                mode={mode}
                anchor={anchor}
                onAnchorChange={goToAnchor}
                width={width}
                gridProps={gridProps}
              />
            )}
          </>
        ) : (
          width > 0 && <CalendarGrid {...gridProps} width={width} />
        )}
      </View>
    );
  }
);
