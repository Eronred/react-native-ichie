import * as React from 'react';
import { View } from 'react-native';

import { CalendarGrid, CalendarGridProps, gridHeightFor, gridWidthFor } from './CalendarGrid';
import { InfinitePager, usePagerOrigin } from './InfinitePager';
import { DateString, monthOf } from './core/date';
import { monthRows } from './core/grid';
import { pagesBetween, stepAnchor } from './paging';

type PageProps = Omit<CalendarGridProps, 'style' | 'width'> & { pageWidth: number };

// Shallow comparison: swiping re-renders nothing, a selection change re-renders each mounted page once.
const Page = React.memo(function Page({ pageWidth, ...gridProps }: PageProps) {
  return (
    <View style={{ width: pageWidth }}>
      <CalendarGrid {...gridProps} width={pageWidth} />
    </View>
  );
});

export interface PagerProps {
  mode: 'month' | 'week';
  anchor: DateString;
  onAnchorChange: (anchor: DateString) => void;
  width: number;
  gridProps: Omit<CalendarGridProps, 'style' | 'width'>;
}

/** The months or the weeks of a calendar, paged by swiping. */
export function Pager({ mode, anchor, onAnchorChange, width, gridProps }: PagerProps) {
  const {
    firstDay = 1,
    fixedWeeks = false,
    cellHeight = 'square',
    gap = 0,
    showWeekdays = true,
    columns = 7,
    showWeekNumbers,
  } = gridProps;
  // Every page is a number of months or weeks from the origin.
  const [origin, offset] = usePagerOrigin(anchor, (from) =>
    pagesBetween(mode, from, anchor, firstDay)
  );

  const renderPage = (page: number) => {
    const pageAnchor = stepAnchor(mode, origin, page);
    return (
      <Page
        {...gridProps}
        mode={mode}
        date={pageAnchor}
        month={monthOf(pageAnchor)}
        pageWidth={width}
        // In month mode one weekday row above the pager serves every page.
        showWeekdays={mode === 'week' && showWeekdays}
      />
    );
  };

  // Months have 4–6 rows: the list is as tall as the visible one. A week strip sizes itself.
  const height =
    mode === 'month'
      ? gridHeightFor(
          monthRows(monthOf(anchor), { firstDay, fixedWeeks, columns }),
          gridWidthFor(width, showWeekNumbers && columns === 7),
          cellHeight,
          gap,
          columns
        )
      : undefined;

  return (
    <InfinitePager
      key={origin}
      offset={offset}
      // Stepping from the anchor, not the origin, keeps the day of the week it stands on.
      onOffsetChange={(next) => onAnchorChange(stepAnchor(mode, anchor, next - offset))}
      width={width}
      renderPage={renderPage}
      style={height === undefined ? undefined : { height }}
    />
  );
}
