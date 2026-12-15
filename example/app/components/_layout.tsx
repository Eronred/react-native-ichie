import { Stack } from 'expo-router';

export default function ComponentsLayout() {
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="index" options={{ title: 'Components', headerLargeTitle: true }} />
      <Stack.Screen name="range" options={{ title: 'Range picker' }} />
      <Stack.Screen name="expandable" options={{ title: 'Expandable' }} />
      <Stack.Screen name="hook" options={{ title: 'useCalendar' }} />
      <Stack.Screen name="locale" options={{ title: 'Localization' }} />
      <Stack.Screen name="list" options={{ title: 'Month list' }} />
      <Stack.Screen name="horizontal" options={{ title: 'Months side by side' }} />
      <Stack.Screen name="periods" options={{ title: 'Periods' }} />
      <Stack.Screen name="agenda" options={{ title: 'Agenda' }} />
      <Stack.Screen name="timeline" options={{ title: 'Timeline' }} />
      <Stack.Screen name="benchmark" options={{ title: 'Benchmark' }} />
      <Stack.Screen name="theme" options={{ title: 'Themes' }} />
      <Stack.Screen name="year" options={{ title: 'Year' }} />
      <Stack.Screen name="cells" options={{ title: 'Cell content' }} />
      <Stack.Screen name="week" options={{ title: 'Days side by side' }} />
      <Stack.Screen name="picker" options={{ title: 'Date picker' }} />
      <Stack.Screen name="remote" options={{ title: 'Remote data' }} />
    </Stack>
  );
}
