import * as React from 'react';
import { StyleSheet } from 'react-native';
import { CalendarList } from 'react-native-ichie';

import { MONTH, TODAY } from '../../lib/data';
import { Screen, Status } from '../../lib/ui';

export default function HorizontalScreen() {
  const [visible, setVisible] = React.useState(MONTH);
  return (
    <Screen style={styles.screen}>
      <Status testID="horizontal-month">Visible month · {visible}</Status>
      <CalendarList
        horizontal
        pagingEnabled
        initialMonth={MONTH}
        today={TODAY}
        locale="en-US"
        selectionMode="range"
        showWeekNumbers
        onVisibleMonthChange={setVisible}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#ffffff', paddingHorizontal: 16 },
});
