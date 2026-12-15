import * as React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { WeekdayRow, gridHeightFor, gridWidthFor, useWeekdays } from './CalendarGrid';
import { PageHeader } from './CalendarHeader';
import { useProvidedSelection, useSharedDate } from './CalendarProvider';
import { Pager } from './Pager';
import { DateString, MonthString, monthOf } from './core/date';
import { monthRowCount } from './core/grid';
import { localeLabel } from './core/locale';
import { useExpansion } from './expansion';
import type { Expansion } from './expansion';
import { DaysDragContext } from './gestures';
import { anchorFor, focusIn, stepAnchor, weekRowOf } from './paging';
import { EMPTY_SELECTION, useControllableState, useRequestedState, useWidth } from './state';
import { useCalendarAppearance } from './theme';
import { useToday } from './today';
import type { DayInfo, ExpandableCalendarProps, ExpandableCalendarRef } from './types';

// Long enough after mounting that building the month does not slow the first frames.
const MONTH_MOUNT_DELAY = 400;

/**
 * A week strip that opens into a month: drag the calendar or its knob, or tap the knob.
 * Both are paged by swiping. The week kept when it closes is the one with the day last
 * picked, or today.
 */
export const ExpandableCalendar = React.forwardRef<ExpandableCalendarRef, ExpandableCalendarProps>(
  function ExpandableCalendar(ownProps, ref) {
    const props = useProvidedSelection(ownProps);
    const [sharedDate] = useSharedDate(props.date, undefined);
    const {
      expanded: controlledExpanded,
      defaultExpanded = false,
      onExpandedChange,
      panEnabled = true,
      showKnob = true,
      renderKnob,
      closeOnDayPress = false,
      header = true,
      onMonthChange,
      onDateChange,
      onDayPress,
      style,
      width: widthProp,
      selection: controlledSelection,
      defaultSelection,
      onSelectionChange,
      ...rest
    } = props;
    const {
      firstDay = 1,
      fixedWeeks = false,
      cellHeight = 'square',
      gap = 0,
      locale,
      showWeekdays = true,
      weekdayFormat = 'short',
    } = rest;

    const today = useToday(props.today);
    const [initial] = React.useState(today);
    const [anchor, setAnchor] = useRequestedState(sharedDate ?? initial);
    const [selection, setSelection] = useControllableState(
      controlledSelection,
      defaultSelection ?? EMPTY_SELECTION,
      onSelectionChange
    );
    const [width, onLayout] = useWidth(widthProp);

    const [expanded, setExpanded] = useControllableState(
      controlledExpanded,
      defaultExpanded,
      onExpandedChange
    );
    // While it moves, the month is what is on screen.
    const [moving, setMoving] = React.useState(false);
    const showsWeek = !expanded && !moving;
    // A calendar that opens as a week strip first draws one strip; the month is built
    // just after, so it is there before the first drag.
    const [monthMounted, setMonthMounted] = React.useState(expanded);
    if (!showsWeek && !monthMounted) setMonthMounted(true);
    React.useEffect(() => {
      const timer = setTimeout(() => setMonthMounted(true), MONTH_MOUNT_DELAY);
      return () => clearTimeout(timer);
    }, []);

    const gridWidth = gridWidthFor(width, rest.showWeekNumbers);
    const weekHeight = gridHeightFor(1, gridWidth, cellHeight, gap);
    const monthHeight = gridHeightFor(
      monthRowCount(monthOf(anchor), { firstDay, fixedWeeks }),
      gridWidth,
      cellHeight,
      gap
    );
    const rowPitch = weekHeight + gap;

    const goTo = (target: DateString) => {
      if (target === anchor) return;
      setAnchor(target);
      onDateChange?.(target);
      if (monthOf(target) !== monthOf(anchor)) onMonthChange?.(monthOf(target));
    };
    // The month pager only knows months: pick the day to stand on inside the new one.
    const goToMonth = (target: DateString) => goTo(focusIn(monthOf(target), [selection[0], today]));
    const step = (pages: number) =>
      expanded
        ? goToMonth(stepAnchor('month', anchor, pages))
        : goTo(stepAnchor('week', anchor, pages));
    const previous = () => step(-1);
    const next = () => step(1);

    const settle = (open: boolean) => {
      if (open === expanded) return;
      setExpanded(open);
    };

    const { palette } = useCalendarAppearance();
    // A finger dragging over the days is selecting them, not opening the calendar.
    const [selecting, setSelecting] = React.useState(false);
    const expansion = useExpansion({
      expanded,
      dragEnabled: panEnabled && !selecting,
      showsWeek,
      weekHeight,
      monthHeight,
      weekOffset: weekRowOf(anchor, firstDay) * rowPitch,
      onMovingChange: setMoving,
      onSettle: settle,
    });
    // Every change of `expanded` is animated in one place, whoever asked for it.
    const [shown, setShown] = React.useState(expanded);
    if (expanded !== shown) {
      setShown(expanded);
      setMoving(true);
    }
    const animate = React.useEffectEvent(expansion.animateTo);
    React.useEffect(() => animate(shown), [shown]);

    React.useImperativeHandle(ref, () => ({
      previous,
      next,
      goTo: (date: DateString | MonthString) => goTo(anchorFor('week', date)),
      expand: () => settle(true),
      collapse: () => settle(false),
      toggle: () => settle(!expanded),
    }));

    const handleDayPress = (day: DayInfo) => {
      onDayPress?.(day);
      if (day.isDisabled) return;
      goTo(day.date);
      if (closeOnDayPress && expanded) settle(false);
    };

    const weekdays = useWeekdays(firstDay, weekdayFormat, locale);

    const gridProps = {
      ...rest,
      today,
      // One weekday row above serves the week and the month.
      showWeekdays: false,
      selection,
      onSelectionChange: setSelection,
      onDayPress: handleDayPress,
    };

    const AnimatedView = expansion.View;

    // The month slides up behind the window until only the anchor's week is left in it.
    return (
      <View style={style} onLayout={onLayout}>
        <DaysDragContext.Provider value={setSelecting}>
          {expansion.wrap(
            <View collapsable={false} {...expansion.dragProps}>
              <PageHeader
                header={header}
                mode="month"
                anchor={anchor}
                firstDay={firstDay}
                locale={locale}
                previous={previous}
                next={next}
              />
              {showWeekdays && (
                <WeekdayRow
                  days={weekdays}
                  gap={gap}
                  weekdayStyle={rest.weekdayStyle}
                  renderWeekday={rest.renderWeekday}
                  showWeekNumbers={rest.showWeekNumbers}
                />
              )}
              {width > 0 && (
                <AnimatedView style={[styles.window, expansion.windowStyle]}>
                  {monthMounted && (
                    <Layer View={AnimatedView} visible={!showsWeek} style={expansion.monthStyle}>
                      <Pager
                        mode="month"
                        anchor={anchor}
                        onAnchorChange={goToMonth}
                        width={width}
                        gridProps={gridProps}
                      />
                    </Layer>
                  )}
                  <Layer
                    View={AnimatedView}
                    visible={showsWeek}
                    style={[styles.week, expansion.weekStyle]}>
                    <Pager
                      mode="week"
                      anchor={anchor}
                      onAnchorChange={goTo}
                      width={width}
                      gridProps={gridProps}
                    />
                  </Layer>
                </AnimatedView>
              )}
              {showKnob && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={localeLabel(expanded ? 'collapse' : 'expand', locale)}
                  accessibilityState={{ expanded }}
                  style={styles.knobArea}
                  onPress={() => settle(!expanded)}>
                  {renderKnob ? (
                    renderKnob(expanded)
                  ) : (
                    <View style={[styles.knob, { backgroundColor: palette.handle }]} />
                  )}
                </Pressable>
              )}
            </View>
          )}
        </DaysDragContext.Provider>
      </View>
    );
  }
);

interface LayerProps {
  View: Expansion['View'];
  visible: boolean;
  style: unknown;
  children: React.ReactNode;
}

/**
 * Stays mounted while not shown, so showing it is instant. Its style hides it; here it is
 * also taken away from touches and screen readers.
 */
function Layer({ View: LayerView, visible, style, children }: LayerProps) {
  return (
    <LayerView
      style={style}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}>
      {children}
    </LayerView>
  );
}

const styles = StyleSheet.create({
  window: { overflow: 'hidden' },
  week: { position: 'absolute', top: 0, left: 0, right: 0 },
  knobArea: { height: 28, alignItems: 'center', justifyContent: 'center' },
  knob: { width: 36, height: 4, borderRadius: 2 },
});
