import { Stack } from 'expo-router';

export default function LooksLayout() {
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="index" options={{ title: 'Looks', headerLargeTitle: true }} />
    </Stack>
  );
}
