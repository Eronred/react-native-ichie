import { usePathname } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';

// Pages that fill the screen and bring their own buttons along the bottom.
const FULL_SCREEN = ['/components/week'];

export default function RootLayout() {
  const pathname = usePathname();
  return (
    <NativeTabs hidden={FULL_SCREEN.includes(pathname)}>
      <NativeTabs.Trigger name="(looks)">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'sparkles', selected: 'sparkles' }}
          md="auto_awesome"
        />
        <NativeTabs.Trigger.Label>Looks</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="components">
        <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
        <NativeTabs.Trigger.Label>Components</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon sf="gearshape" md="settings" />
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
