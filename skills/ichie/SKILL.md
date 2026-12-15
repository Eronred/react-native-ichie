---
name: ichie
description: Build calendars in React Native or Expo with react-native-ichie. Use when adding a month or week calendar, date or range selection, a date picker, a scrolling list of months, a year view, an expandable week strip or an agenda to an app that has (or should get) this package, or when a calendar built with it behaves wrongly.
---

# ichie

The grid of a calendar is drawn by one native view (CoreGraphics on iOS, Canvas on
Android). A day is not a React view but a description (`DayData`) painted from a theme
(`CalendarTheme`). Without the native module (web, Expo Go) the same props drive a React
renderer, so code never branches on the platform.

## Before writing code

- Install with `npx expo install react-native-ichie`. It has native code: it
  needs a development build and the New Architecture, not Expo Go.
  If the package is not in the app yet, follow the `ichie-setup` skill first.
- Read the installed version's types (`node_modules/react-native-ichie/build/index.d.ts`)
  when a prop here does not exist: the types are the source of truth.

## Rules that hold everywhere

- Dates are strings: `'YYYY-MM-DD'` for a day, `'YYYY-MM'` for a month. Never pass `Date`.
  Use the exported helpers (`addDays`, `addMonths`, `diffDays`, `todayString`,
  `startOfWeek`, `weekdayOf`, `formatDate`, `formatMonth`) instead of date libraries.
- A selection is always an array of dates, whatever the mode (`'none'`, `'single'`,
  `'multiple'`, `'range'`): one date for `'single'`, every picked day for `'multiple'`,
  `[start, end]` for `'range'`. `onSelectionChange` may give an empty array.
  `selectionRange()` and `rangeSelection()` convert between a range selection and
  `{ start, end }`.
- `month` and `date` say where to go; they do not pin the calendar. When they change the
  calendar follows, and swipes, arrows and the ref still turn pages. Listen with
  `onMonthChange` / `onDateChange` if you show the visible month yourself.
- `firstDay` is 0 = Sunday … 6 = Saturday, default 1.
- Keep `days` referentially stable (module constant or `useMemo`): the grid is rebuilt
  when it changes. `theme` is compared by content and may be written inline.
- Pass `today` when the app has its own idea of today (tests, time zones). Otherwise
  today follows the device and stays current: it changes at midnight and when the app is
  opened again. `useToday()` gives the same value to your own components; do not keep
  `todayString()` in state or a module constant.

## Which component

| Need | Use |
|---|---|
| One month or one week | `Calendar` (`mode="week"` for a week) |
| Swipe between months or weeks | `Calendar swipeable` (add `header` for title and arrows) |
| Week strip that pulls open into a month | `ExpandableCalendar` |
| Many months, scrolling | `CalendarList` (vertical; `horizontal pagingEnabled` for pages) |
| Twelve months at once | `YearView` |
| Pick a date or a range and confirm | `DatePickerModal` (`presentation="sheet"` or `"dialog"`), or `DatePicker` inline |
| Calendar over a list of items by day | `Agenda`, or `AgendaList` in your own `CalendarProvider` |
| Days against the hours | see the `ichie-schedule` skill |
| One page per day under a calendar, swiped sideways | `DayPager` with the calendar's date |
| Your own controls around a calendar | `useCalendar()` and spread `calendar.props` |
| A month laid out entirely by you | `useMonthGrid(month, { firstDay })` |

## Typical code

```tsx
import { Calendar } from 'react-native-ichie';

const [range, setRange] = useState<string[]>([]);

<Calendar
  month="2026-07"
  swipeable
  header
  selectionMode="range"
  selection={range}
  onSelectionChange={setRange}
  dragToSelect // long-press, then drag
  minDate="2026-07-01"
/>;
```

Several components on one date need no wiring inside a provider:

```tsx
<CalendarProvider defaultDate={today} onDateChange={setDate}>
  <ExpandableCalendar selectionMode="single" />
  <AgendaList
    sections={sections} // [{ date: '2026-07-17', data: [item, item] }], in date order
    renderItem={renderRow}
    keyExtractor={(item) => item.id}
  />
</CalendarProvider>
```

Marking days is data, not components:

```tsx
const days = useMemo(
  () => ({
    '2026-07-17': { dots: ['#0a84ff'] },
    '2026-07-18': { variant: 'busy', lines: ['Dentist', { text: 'Flight', color: '#e5645a' }] },
  }),
  []
);
<Calendar days={days} theme={{ variants: { busy: { backgroundColor: '#f2f2f5' } } }} />;
```

## Header, navigation, picker

```tsx
const ref = useRef<CalendarRef>(null); // previous(), next(), goTo('2026-09' or a date)

<Calendar
  ref={ref}
  swipeable
  header={{ monthFormat: { month: 'short', year: '2-digit' }, showArrows: true, loading }}
  // or header={({ title, previous, next }) => <MyHeader … />}; header alone is the default
  showWeekNumbers
  haptics
  locale="es-ES"
/>;
```

- `ExpandableCalendarRef` adds `expand()`, `collapse()`, `toggle()`; `CalendarListRef`
  has `scrollToMonth(month, animated?)`. `ExpandableCalendar` takes `expanded` /
  `defaultExpanded`, `onExpandedChange`, `panEnabled`, `showKnob`, `renderKnob`,
  `closeOnDayPress`.
- `useCalendar({ mode, selectionMode })` returns `title`, `previous`, `next`, `goTo`,
  `goToToday`, `showsToday`, `mode` / `setMode`, `selection` and `props` to spread.
- Names come from `Intl` for any `locale`. To word them yourself, fill
  `LocaleConfig.locales.xx` (month and day names, Sunday first) and set
  `LocaleConfig.defaultLocale`.

```tsx
<DatePickerModal
  visible={open}
  mode="range" // or 'single'; the value is then one date string
  value={range} // { start, end }
  presentation="sheet"
  bottomInset={insets.bottom + 12} // the library does not read the safe area
  onConfirm={(value) => { setRange(value); setOpen(false); }}
  onCancel={() => setOpen(false)}
/>
```

Nothing is reported until Done. `YearView` takes `year`, `monthsPerRow` and
`onMonthPress`.

For how a cell looks (shapes, rings, progress, images, palettes, dark mode) see the
`ichie-design` skill.

## Mistakes to avoid

- **Mounting a view per day.** `renderDay` is for the few days nothing else can draw.
  Return `null` for the rest: only the days you return content for become React views.
  That content takes no touches; use `onDayPress`.
- **`ExpandableCalendar` or `CalendarList` inside a vertical `ScrollView`.** The scroll
  view takes the vertical drag. Put scrolling content below the calendar; give
  `CalendarList` a bounded height (it is `flex: 1`).
- **Reading the selection as a single value.** It is `selection[0]`.
- **Forcing `renderer="js"`.** Leave it `'auto'`; the React renderer is several times
  slower and exists as the fallback.
- **Agenda rows of one height without `itemHeight`.** Give it: the list can then open at
  and jump to any day at once.
- **`items` on `AgendaList`.** `Agenda` takes `items` keyed by date; `AgendaList` takes
  `sections` (`{ date, data }[]`).
- **Old prop names.** There is no `hideArrows`, `monthFormat`, `renderArrow` or `loading`
  on `Calendar` (they live in `header={{ … }}`), no `disablePan` / `hideKnob` (use
  `panEnabled={false}` / `showKnob={false}`), no `labelHidden` (use `showLabel: false`).
- **Text that ignores the palette.** Inside `CalendarThemeProvider`, take colors for your
  own header or rows from `useCalendarAppearance().palette`.

## Checking your work

Run the app on a development build and look at the calendar; a typecheck does not show a
mis-themed or empty grid. Check the selection callback with a real press, a month change
by swiping, and right-to-left if the app supports it (the grid mirrors by itself).

In tests, pass `today` so the output does not change with the date.
