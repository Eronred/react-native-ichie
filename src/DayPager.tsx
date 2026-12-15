import * as React from 'react';
import { StyleSheet, View } from 'react-native';

import { useSharedDate } from './CalendarProvider';
import { InfinitePager, usePagerOrigin } from './InfinitePager';
import { addDays, diffDays, todayString } from './core/date';
import { useRequestedState, useWidth } from './state';
import type { DayPagerProps } from './types';

interface PageProps {
  date: string;
  width: number;
  render: DayPagerProps['renderPage'];
}

// Compared shallowly: give `renderPage` a stable identity (`useCallback`) and a swipe
// or an unrelated update of the parent re-renders no page.
const Page = React.memo(function Page({ date, width, render }: PageProps) {
  return <View style={{ width }}>{render(date)}</View>;
});

/**
 * The content of a day, paged by swiping sideways: an agenda, a timeline, anything.
 * Give it the same `date` as the calendar above it and the two move together.
 */
export function DayPager({
  date: ownDate,
  onDateChange,
  renderPage,
  width: widthProp,
  style,
}: DayPagerProps) {
  const [requested, shareDate] = useSharedDate(ownDate, onDateChange);
  // The day first shown when nothing asks for one: it does not jump at midnight.
  const [initial] = React.useState(todayString);
  const [date, setDate] = useRequestedState(requested ?? initial);
  // Every page is a number of days from the origin.
  const [origin, offset] = usePagerOrigin(date, (from) => diffDays(date, from));
  const [width, onLayout] = useWidth(widthProp);

  return (
    <View style={[styles.pager, style]} onLayout={onLayout}>
      {width > 0 && (
        <InfinitePager
          key={origin}
          offset={offset}
          onOffsetChange={(page) => {
            const next = addDays(origin, page);
            setDate(next);
            shareDate(next);
          }}
          width={width}
          renderPage={(page) => (
            <Page date={addDays(origin, page)} width={width} render={renderPage} />
          )}
          style={styles.list}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pager: { flex: 1 },
  list: { flex: 1 },
});
