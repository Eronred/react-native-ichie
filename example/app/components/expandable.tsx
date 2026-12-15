import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import { DayPager, ExpandableCalendar } from 'react-native-ichie';
import type { DayData } from 'react-native-ichie';

import { LIGHT_TIMELINE, Timeline } from '../../lib/Timeline';
import { TODAY } from '../../lib/data';
import { eventsOn, useDayMarks, useEventsByDate } from '../../lib/store';
import { Status, Screen } from '../../lib/ui';

const marked = (): DayData => ({ dots: ['#007aff'] });

export default function ExpandableScreen() {
  const [expanded, setExpanded] = React.useState(false);
  const [date, setDate] = React.useState(TODAY);
  const selection = React.useMemo(() => [date], [date]);
  const byDate = useEventsByDate();
  const days = useDayMarks(byDate, marked);
  const renderPage = React.useCallback(
    (day: string) => <Timeline events={eventsOn(byDate, day)} colors={LIGHT_TIMELINE} />,
    [byDate]
  );
  return (
    <Screen style={styles.screen} extendsUnderTabBar>
      {/* The calendar is not inside a scroll view: a vertical drag belongs to it alone. */}
      <View style={styles.calendar}>
        <Status testID="expandable-state">
          {expanded ? 'Month open' : 'Week'} · {date}
        </Status>
        <ExpandableCalendar
          date={date}
          today={TODAY}
          locale="en-US"
          selectionMode="single"
          dragToSelect
          selection={selection}
          onSelectionChange={(s) => s.length > 0 && setDate(s[0])}
          onExpandedChange={setExpanded}
          days={days}
          cellHeight={44}
        />
      </View>
      {/* The same date drives both: swipe the timeline sideways and the calendar follows. */}
      <DayPager date={date} onDateChange={setDate} renderPage={renderPage} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#f2f2f7' },
  calendar: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
});
