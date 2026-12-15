---
name: ichie-migrate
description: Migrate an app from react-native-calendars to react-native-ichie. Use when replacing Calendar, CalendarList, WeekCalendar, ExpandableCalendar, Agenda, AgendaList, Timeline, markedDates, dayComponent or LocaleConfig from react-native-calendars.
---

# From react-native-calendars

Migrate one screen at a time; both packages can be installed together. The new package
needs a development build and the New Architecture.

## Steps

1. Find every import of `react-native-calendars` and list the components and props used.
2. Convert the data first (below), then swap the component, then restyle.
3. Run the screen and compare it with the old one: selection, marked days, month change,
   disabled days, locale.
4. Remove `react-native-calendars` when no import is left.

## Data

- `markedDates` becomes `days`, and the styling moves out of the data into `theme`:

```tsx
// before
markedDates={{ '2026-07-17': { selected: true, marked: true, dotColor: 'red' } }}
// after
selectionMode="single"
selection={['2026-07-17']}
days={{ '2026-07-17': { dots: ['red'] } }}
```

- `selected` in `markedDates` becomes the `selection` array with a `selectionMode`.
  Do not keep selection inside `days`.
- Multi-dot: `dots: [color, color]`. Custom styles: a named entry in `theme.variants` and
  `variant: 'name'` on the day.
- Periods: `periodMarks([{ start, end, color }])` returns the `days` for them; with
  `theme.day.periodHeight` set they are thin stacked bars (multi-period).
- `onDayPress(day)` gives `day.date` (`'YYYY-MM-DD'`), not `day.dateString`.
- `current` becomes `month` (`'YYYY-MM'`) or `date`.

## Props

| react-native-calendars | Here |
|---|---|
| `enableSwipeMonths` | `swipeable` |
| `markingType`, `onDayLongPress` | no marking type (the layers combine); `onDayLongPress` is the same |
| `disablePan`, `hideKnob` (`ExpandableCalendar`) | `panEnabled={false}`, `showKnob={false}` |
| `renderHeader`, `monthFormat`, `renderArrow`, `hideArrows` | `header`: `true`, a function, or `{ monthFormat, renderArrow, showArrows: false }` |
| `hideExtraDays` | `showOutsideDays={false}` |
| `showSixWeeks` | `fixedWeeks` |
| `hideDayNames` | `showWeekdays={false}` |
| `disabledDaysIndexes` | `disabledWeekdays` |
| `displayLoadingIndicator` | `header={{ loading: true }}` |
| `dayComponent` | `renderDay`, returning `null` for ordinary days |
| `theme` (flat keys such as `todayTextColor`) | `CalendarTheme` (`today: { textColor }`), or a palette |
| `minDate`, `maxDate`, `disabledByDefault`, `firstDay`, `showWeekNumbers`, `allowSelectionOutOfRange` | the same |

## Components

| react-native-calendars | Here |
|---|---|
| `Calendar` | `Calendar` |
| `WeekCalendar` | `Calendar mode="week" swipeable` |
| `CalendarList` | `CalendarList` (`horizontal pagingEnabled`, or `Calendar swipeable`) |
| `CalendarProvider`, `CalendarContext` | `CalendarProvider`, `useCalendarContext()` |
| `ExpandableCalendar` | `ExpandableCalendar` |
| `Agenda` | `Agenda`; `items` keyed by date, each an array of your own objects |
| `AgendaList` | `AgendaList`; `sections` as `{ date, data }[]` (was `{ title, data }`) |
| `Timeline`, `TimelineList` | the same names; times are minutes from midnight, see `ichie-schedule` |
| `LocaleConfig` | `LocaleConfig`, same shape; `Intl` covers locales you do not register |

## What changes in behavior

- A `dayComponent` that rendered every day should usually disappear: express it with
  `theme` and `days` (see `ichie-design`) and keep `renderDay` for exceptions.
- Disabled days never receive presses; there is no `disableAllTouchEventsFor…` to set.
- The old flat `theme` object is not read. Translate the colors you used into a palette
  on `CalendarThemeProvider` first; most screens then need no per-calendar theme.
- Timeline events with `start`/`end` as date-time strings must be converted to a date
  key plus minutes.
