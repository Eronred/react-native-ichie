import * as React from 'react';
import { I18nManager, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { resetData } from '../../lib/store';

export default function Settings() {
  // The layout direction is read once at launch, so the switch shows what the next launch will use.
  const [rtl, setRtl] = React.useState(I18nManager.isRTL);
  const [resets, setResets] = React.useState(0);
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.screen}
      contentContainerStyle={styles.content}>
      <View style={styles.row}>
        <Text style={styles.label}>Right-to-left layout</Text>
        <Switch
          accessibilityLabel="Right-to-left layout"
          value={rtl}
          onValueChange={(value) => {
            I18nManager.allowRTL(true);
            I18nManager.forceRTL(value);
            setRtl(value);
          }}
        />
      </View>
      <Text style={styles.note}>
        {rtl === I18nManager.isRTL
          ? 'Mirrors every calendar: columns, swiping and arrows.'
          : 'Close and reopen the app to apply.'}
      </Text>
      <Pressable
        accessibilityRole="button"
        style={[styles.row, styles.reset]}
        onPress={() => {
          resetData();
          setResets((n) => n + 1);
        }}>
        <Text style={styles.resetLabel}>Reset sample data</Text>
      </Pressable>
      <Text style={styles.note}>
        {resets === 0
          ? 'Every page shares one set of events and moods. This brings back the original ones.'
          : 'Sample data is back to the original.'}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f2f2f7' },
  content: { padding: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  label: { fontSize: 17, color: '#000000' },
  reset: { marginTop: 28, paddingVertical: 14 },
  resetLabel: { fontSize: 17, color: '#ff3b30' },
  note: { fontSize: 13, color: '#8a8a8e', marginTop: 8, marginHorizontal: 16, textAlign: 'left' },
});
