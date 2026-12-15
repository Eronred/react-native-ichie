---
name: ichie-setup
description: Install and set up react-native-ichie in a React Native or Expo app. Use when the user asks to add, install or set up this calendar package, when an import of react-native-ichie fails, when the calendar shows but is not drawn natively, or when a build fails after adding it.
---

# Setting up react-native-ichie

The package has native code (one view on iOS, one on Android). Installing it is three
steps: add the package, rebuild the native app, put a calendar on a screen. Do them in
this order and check each one before the next.

## 1. Look at the project first

Read `package.json` and `app.json` / `app.config.*` before changing anything:

- **Expo project** (`expo` in dependencies): continue with step 2.
- **React Native without Expo**: the package is an Expo module, so the app needs Expo
  modules first. Tell the user, then run `npx install-expo-modules@latest` and let them
  review what it changed.
- **New Architecture**: it must be on (`newArchEnabled` is not `false` in the app config
  or `gradle.properties` / `Podfile.properties.json`). If the user turned it off, ask
  before turning it on: it affects their other native modules.
- **iOS deployment target**: the pod needs iOS 16.4 or later. If the app targets less,
  `pod install` fails with a message about the deployment target. Raise it with the
  `expo-build-properties` plugin (`ios.deploymentTarget: "16.4"`), after telling the user.
- **Expo Go**: it cannot load the native view. The calendar still works there, drawn by
  the React renderer, which is several times slower. Say so if the user runs Expo Go.

## 2. Install

```bash
npx expo install react-native-ichie
```

Use the project's own package manager if it is not npm (`pnpm`, `yarn`, `bun`):
`expo install` picks it from the lock file. Nothing goes into the `plugins` array; the
module links itself.

Two packages are optional. If the app already has them, the week-to-month animation of
`ExpandableCalendar` runs on the UI thread; do not add them only for this:
`react-native-reanimated` (3.15 or later) and `react-native-gesture-handler` (2 or later).

## 3. Rebuild the native app

A JavaScript reload is not enough after adding native code.

```bash
npx expo run:ios       # or: npx expo run:android
```

For an app built with EAS, make a new development build instead
(`eas build --profile development`). Builds take minutes: start it, tell the user, and
do not report the setup as done before it has finished.

## 4. A first calendar

Put one on a screen the user can reach, so there is something to look at:

```tsx
import { useState } from 'react';
import { Calendar } from 'react-native-ichie';

export function CalendarScreen() {
  const [selection, setSelection] = useState<string[]>([]);
  return (
    <Calendar
      swipeable
      header
      selectionMode="single"
      selection={selection}
      onSelectionChange={setSelection}
    />
  );
}
```

For a brand color, dark mode or text scaling everywhere, wrap the app once:

```tsx
import { CalendarThemeProvider } from 'react-native-ichie';

<CalendarThemeProvider scheme="system" palette={{ accent: '#7c3aed' }}>
  <App />
</CalendarThemeProvider>;
```

Then ask what the calendar is for, and continue with the matching skill: `ichie` (which
component), `ichie-design` (how days look), `ichie-schedule` (timelines), `ichie-migrate`
(coming from react-native-calendars).

## 5. Check it

- The app builds and opens on a simulator, emulator or device.
- The month shows, a press selects a day, a swipe changes the month.
- A typecheck passes (`npx tsc --noEmit`).

Tell the user which of these you ran and on what, and which you did not.

## When it goes wrong

| What you see | Cause | Do |
|---|---|---|
| `Unable to resolve module react-native-ichie` | not installed, or Metro started before the install | install, then restart Metro with `npx expo start --clear` |
| The calendar shows, but slowly, or the app runs in Expo Go | the native view is not in the binary, so the React renderer draws | rebuild the native app (step 3) |
| `pod install` complains about the deployment target | the app targets iOS below 16.4 | raise it (step 1) |
| Build errors that mention Fabric or the old architecture | New Architecture is off | turn it on, with the user's agreement |
| It worked before a package upgrade and now crashes on launch | the binary is older than the JavaScript | rebuild the native app |

Do not edit files inside `node_modules/react-native-ichie`, and do not force
`renderer="js"` to get past a build problem: fix the build.
