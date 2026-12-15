import * as React from 'react';
import { Calendar } from 'react-native-ichie';
import type { Selection } from 'react-native-ichie';

import { MONTH, TODAY } from '../../lib/data';
import { Page, Status } from '../../lib/ui';

export default function RangeScreen() {
  const [selection, setSelection] = React.useState<Selection>(['2026-07-08', '2026-07-12']);
  return (
    <Page>
      <Status testID="range-label">
        {selection.length === 2
          ? `${selection[0]} → ${selection[1]}`
          : (selection[0] ?? 'Pick a start day')}
      </Status>
      <Calendar
        month={MONTH}
        today={TODAY}
        locale="en-US"
        header
        swipeable
        selectionMode="range"
        selection={selection}
        onSelectionChange={setSelection}
        cellHeight={46}
      />
    </Page>
  );
}
