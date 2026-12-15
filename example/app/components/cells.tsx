import * as React from 'react';
import { ScrollView } from 'react-native';
import { Calendar } from 'react-native-ichie';
import type { CalendarTheme, DayData, Selection } from 'react-native-ichie';

import { MONTH, TODAY, seeded } from '../../lib/data';
import { Page, Status } from '../../lib/ui';

const PHOTO = require('../../assets/sunset.png');

const THEME: CalendarTheme = {
  day: { shape: 'circle', inset: 3, progressColor: '#34c759', progressTrackColor: '#e5f7ea' },
  today: { shape: 'circle', borderWidth: 0, fontWeight: '800' },
  variants: { photo: { showLabel: false } },
};

/** A progress arc on every weekday, a bundled picture and a remote one. */
const DAYS: Record<string, DayData> = (() => {
  const days: Record<string, DayData> = {};
  for (let day = 1; day <= 31; day++) {
    const date = `${MONTH}-${String(day).padStart(2, '0')}`;
    days[date] = { progress: date > TODAY ? 0 : seeded(date) };
  }
  days['2026-07-04'] = { image: PHOTO, variant: 'photo' };
  days['2026-07-05'] = { image: 'https://picsum.photos/id/237/200/200', variant: 'photo' };
  return days;
})();

export default function CellsScreen() {
  const [selection, setSelection] = React.useState<Selection>([]);
  const [paint, setPaint] = React.useState<Selection>([]);
  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <Status>Progress arcs and pictures, drawn natively</Status>
        <Calendar month={MONTH} today={TODAY} locale="en-US" header theme={THEME} days={DAYS} />
        <Status testID="drag-range">
          {selection.length === 2
            ? `${selection[0]} → ${selection[1]}`
            : 'Long-press a day, then drag: a range'}
        </Status>
        <Calendar
          month={MONTH}
          today={TODAY}
          locale="en-US"
          selectionMode="range"
          selection={selection}
          onSelectionChange={setSelection}
          dragToSelect
          haptics
          cellHeight={44}
        />
        <Status testID="drag-multiple">
          {paint.length > 0 ? `${paint.length} days` : 'Long-press, then drag: every day passed'}
        </Status>
        <Calendar
          month={MONTH}
          today={TODAY}
          locale="en-US"
          renderer="js"
          selectionMode="multiple"
          selection={paint}
          onSelectionChange={setPaint}
          dragToSelect
          cellHeight={44}
        />
      </ScrollView>
    </Page>
  );
}
