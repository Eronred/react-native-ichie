# Ichie

A calendar for React Native and Expo that draws the whole grid in **one native view**
(CoreGraphics on iOS, Canvas on Android) and still lets you build any look you want.

<p align="center">
  <a href="docs/demo.mp4">
    <img src="docs/demo.webp" width="780" alt="Three calendars built with Ichie, side by side: an agenda grid with event titles in each day, a dark planner whose week opens into a month, and a learning streak whose week opens into a month, with a gradient band over a perfect week. Opens the video with controls." />
  </a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/react-native-ichie"><img src="https://img.shields.io/npm/v/react-native-ichie?style=for-the-badge&logo=npm&logoColor=white&label=npm&color=cb3837" alt="react-native-ichie on npm" /></a>
  <a href="https://x.com/imeronn"><img src="https://img.shields.io/badge/Follow_on_X-000000?style=for-the-badge&logo=x&logoColor=white" alt="Follow on X" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-2f6fad?style=for-the-badge" alt="MIT license" /></a>
</p>

## How it works

Other calendars mount one React component per day (42+ views per month). Here a day
is not a view, it is a **description**, and one native view paints all of them.

<p align="center">
  <img src="docs/how-it-works.svg" width="820" alt="A Calendar element goes into a TypeScript core, which turns 42 days into a flat list of cells with fewer than ten styles. One native view paints that list, one list per change. A day is painted in eight layers: shape, fill, border, ring, label, lines, glyph, dots." />
</p>

Each cell's look is resolved from your theme, in this order: `day` → `weekend` →
`outside` → `variants` → `today` → `selection` → `disabled`. Selecting a day sends one
new list and causes one redraw.

When a design cannot be expressed with those layers, pass `renderDay` and the same core
drives a React renderer instead, with memoised cells.

## Install

```bash
npx expo install react-native-ichie
```

It contains native code, so it needs a development build (not Expo Go) and the New
Architecture, on iOS 16.4 or later. On web, and wherever the native view is missing, it
falls back to the React renderer automatically. It is built and tested with Expo SDK 58.

## Usage

```tsx
import { Calendar } from 'react-native-ichie';

<Calendar month="2026-07" selectionMode="range" onSelectionChange={setRange} />
```

### Designing cells

<p align="center">
  <img src="docs/cells.webp" width="260" alt="Days with progress arcs and pictures, drawn natively" />
</p>

```tsx
const theme = {
  day: { shape: 'circle', inset: 5, borderColor: '#e2e2e2', borderWidth: 1.5, fillColor: '#6dd67a' },
  today: { ringColor: '#111', ringWidth: 1.5, ringGap: 2.5 },
  variants: { tracked: { borderColor: '#111' } },
};

const days = {
  '2026-07-01': { variant: 'tracked', fill: 1 },
  '2026-07-02': { variant: 'tracked', fill: 0.75 },
};

<Calendar mode="week" date="2026-07-02" theme={theme} days={days} />
```

`CellStyle` (theme entries): `shape`, `cornerRadius`, `inset`, `backgroundColor`,
`borderColor`, `borderWidth`, `fillColor`, `ringColor`, `ringWidth`, `ringGap`,
`textColor`, `fontSize`, `fontWeight`, `fontFamily`, `labelAlign`, `showLabel`,
`lineColor`, `lineFontSize`, `lineFontFamily`, `lineFontWeight`, `showLineBar`,
`maxLines`, `glyphSize`, `dotSize`, `progressColor`, `progressTrackColor`, `progressWidth`, `opacity`.

`fontFamily` is a font the app ships, by the name a `Text` would use: a family, or the name
it was loaded under with expo-font. On iOS it also takes `'ui-rounded'`,
`'ui-serif'` and `'ui-monospace'`: the system font in that design. Android has no such
names; leave it unset there. The lines take it too, unless they have a `lineFontFamily`.

`DayData` (per day): `variant`, `fill` (0–1), `progress` (0–1, an arc around the day),
`image` (a URL, a file path or `require('./photo.png')`, filling the shape), `lines`,
`glyph`, `dots`, `disabled`, `accessibilityLabel`.

`theme` and the provider's `palette` are compared by content, so they can be written
inline. Keep `days` referentially stable (a module constant or `useMemo`): it can hold
hundreds of entries, so it is compared by identity and the grid is rebuilt when it changes.

When `fill` or `progress` changes on a day already on screen, the new level springs into
place, drawn natively frame by frame. `animated={false}` turns it off; it is also off
while the system's "reduce motion" is on.

### Themes

<p align="center">
  <img src="docs/themes.webp" width="260" alt="A month and a week in the dark scheme with a purple brand palette" />
</p>

A look has three layers, each optional, the later ones winning:

1. **Palette**: thirteen colors (`text`, `textMuted`, `accent`, `onAccent`, `accentSoft`,
   `surface`, `line`, `mark`, `now`, …) that every component takes its defaults from:
   day cells, header, weekday row, agenda headers, timeline, date picker.
2. **Provider theme**: a `CalendarTheme` for every calendar inside the provider.
3. **A calendar's own `theme` prop**.

```tsx
<CalendarThemeProvider
  scheme="system" // 'light' | 'dark' | 'system'
  palette={{ accent: '#7c3aed', mark: '#f59e0b' }} // two colors rebrand everything
  darkPalette={{ accent: '#a78bfa' }} // dark scheme only; `lightPalette` for light only
  fontScale="system" // follows the device's text size, up to maxFontScale (1.4)
  theme={{ day: { shape: 'circle' } }}>
  <App />
</CalendarThemeProvider>
```

Inside a theme, cell styles are merged in this order: `day` → `weekend` → `outside` →
`variants` → `today` → selection state → `disabled`. Between layers, `day` is merged key by
key (set a font size and keep the colors below), while a state such as `today` or a
variant replaces the one below as a whole, so `today: {}` means "today looks like any
other day".

`useCalendarAppearance()` gives your own components the same palette, and
`composeThemes(a, b)` layers themes yourself, for a shared base theme with per-screen
additions. The built-in palettes are exported as `LIGHT_PALETTE` and
`DARK_PALETTE`. Without a provider a calendar uses the light palette at scale 1.

### Selecting by dragging, haptics

```tsx
<Calendar selectionMode="range" dragToSelect haptics />
```

Long-press a day and drag: a range in `'range'` mode, every day passed in `'multiple'`,
the day under the finger in `'single'`. `haptics` adds a light tick to presses, drags and
page changes; `haptic()` plays one from your own code.

### A year at a glance

<p align="center">
  <img src="docs/year.webp" width="260" alt="Twelve small months of one year" />
</p>

```tsx
<YearView year={2026} days={days} onMonthPress={(month) => open(month)} />
```

Twelve months in one native view. It takes the same `days`, `theme` and selection props
as a calendar.

### Picking a date

<p align="center">
  <img src="docs/picker.webp" width="260" alt="A date picker shown as a dialog over the page" />
</p>

```tsx
<DatePickerModal
  visible={open}
  mode="range" // or 'single'
  value={range}
  presentation="sheet" // or 'dialog'
  onConfirm={(value) => { setRange(value); setOpen(false); }}
  onCancel={() => setOpen(false)}
/>
```

`DatePicker` is the same content without the modal. Nothing is reported until Done.
A range is a `DateRange` (`{ start, end }`), the same shape `periodMarks()` takes;
`selectionRange()` and `rangeSelection()` convert between it and a `selection` array.

### Recurring events and time zones

```ts
expandRecurrence('2026-07-13', { frequency: 'weekly', interval: 2, weekdays: [1, 4] },
  '2026-07-20', '2026-08-31'); // the dates inside the window
parseRRule('FREQ=MONTHLY;INTERVAL=3;COUNT=4');

todayIn('Asia/Tokyo');
minutesInTimeZone(Date.now(), 'Europe/Berlin'); // for the "now" line of a Timeline
zonedInstant('2026-07-17', 9 * 60, 'America/New_York'); // epoch ms of 09:00 there
```

Pure functions. Monthly rules on the 31st skip shorter months, as RFC 5545 does.

### Swiping, header and navigation

```tsx
<Calendar month="2026-07" swipeable header onMonthChange={setMonth} />
<Calendar mode="week" date="2026-07-02" swipeable header onDateChange={setDate} />
```

- `swipeable` pages horizontally between months, or weeks in week mode. Only the pages next
  to the visible one are mounted. It mirrors in RTL.
- `header` adds a title with previous/next arrows. Pass a function to render your own from
  `{ mode, month, date, title, previous, next }`, or an object to tune the default one:
  `header={{ monthFormat, showArrows, renderArrow, titleStyle, loading }}`.
- `month` / `date` say which page to show; change them and the calendar goes there.
  A ref gives `previous()`, `next()` and `goTo(date)`.

### Week that opens into a month

<p align="center">
  <img src="docs/expandable.webp" width="260" alt="A week strip pulled open into a month over a list" />
</p>

```tsx
<ExpandableCalendar date="2026-07-02" selectionMode="single" onExpandedChange={setOpen} />
```

A week strip with a knob under it. Drag the knob or the calendar down to open the month, up
to close it, or tap the knob. Weeks and months both page by swiping. Closing keeps the week
of the day last picked. `expanded` / `defaultExpanded`, `panEnabled`, `showKnob`,
`renderKnob` and `closeOnDayPress` tune it; the ref adds `expand()`, `collapse()` and
`toggle()`. It needs no gesture or animation library.

Keep it outside a vertical `ScrollView`: on iOS a scroll view takes over a vertical drag
that starts inside it. Put the scrolling content below the calendar instead.

### Swiping between days

`DayPager` pages the content below a calendar, one day per page: an agenda, a timeline, anything you render. Give it the same date as the calendar and each follows the other.

```tsx
const [date, setDate] = useState(today);

<ExpandableCalendar
  date={date}
  selectionMode="single"
  selection={[date]}
  onSelectionChange={(s) => s.length > 0 && setDate(s[0])}
/>
<DayPager date={date} onDateChange={setDate} renderPage={(day) => <Agenda date={day} />} />
```

A page fills the pager, so a vertical scroll view inside it works as usual. In a cell style, `dotSpacing` and `dotOffset` move the dots of a day: a negative spacing overlaps them into a cluster, a negative offset puts them below the shape.

### Periods, captions and badges

<p align="center">
  <img src="docs/periods.webp" width="260" alt="Period bands across days, and thin stacked bars for overlapping periods" />
</p>

All of these are drawn by the native view, like dots.

```tsx
import { Calendar, periodMarks } from 'react-native-ichie';

// Each range keeps its own row, so overlapping ranges stack instead of crossing.
const days = periodMarks([
  { start: '2026-07-01', end: '2026-07-09', color: '#ef8a80' },
  { start: '2026-07-07', end: '2026-07-16', color: '#6b9bd1' },
]);

<Calendar days={days} theme={{ day: { periodHeight: 5 } }} showWeekNumbers />;
```

- `periods` on a day is a list of `{ color, position }`, where `position` is `'start'`,
  `'middle'`, `'end'` or `'single'`; a transparent color leaves a row empty. `periodHeight: 0` (the default) fills the cell, which gives one connected
  band; a height gives thin stacked bars.
- `caption` is a small line above the day number. `showWeekday: true` in a cell style uses
  the short weekday name, `captionTransform: 'uppercase'` capitalises it.
- `badge` is a band along the bottom of the cell, such as `{ badge: 'TODAY' }`.

### Custom cells

`renderDay` returns React content for a day, or `null` to leave it to the default drawing.
With the native renderer only the days you return something for become React views,
laid over the grid: three special days in a month cost three views, not forty-two.
The grid underneath still takes the presses and describes every day to screen readers,
so the content itself takes no touches; use `onDayPress`.

```tsx
<Calendar
  renderDay={(info) => (info.data?.badge ? <Birthday day={info.day} /> : null)}
  onDayPress={open}
/>
```

### A month that is not a week grid

<p align="center">
  <img src="docs/mood.webp" width="260" alt="A month laid out five days to a row, one face per day" />
</p>

`columns` lays the days of a month out in rows of any length, without weekdays or
outside days:

```tsx
<Calendar columns={5} gap={8} theme={{ day: { shape: 'circle' } }} />
```

### One date, many components

<p align="center">
  <img src="docs/provider.webp" width="260" alt="A week strip over a timeline, both on the same date" />
</p>

Inside a `CalendarProvider`, calendars, `DayPager`, `AgendaList` and `TimelineList` show
and change the same date with no wiring:

```tsx
<CalendarProvider defaultDate="2026-07-17" onDateChange={setDate}>
  <ExpandableCalendar />
  <TimelineList events={eventsByDate} />
</CalendarProvider>
```

`useCalendarContext()` returns `{ date, setDate }` for your own components.

A calendar inside a provider that has no selection props of its own shows the shared
date as its selected day. Give it `selectionMode` (`"none"` included) to decide yourself.

### Agenda

<p align="center">
  <img src="docs/agenda.webp" width="260" alt="A week strip over a list of events grouped by day" />
</p>

```tsx
<Agenda
  items={{ '2026-07-17': [{ id: '1', title: 'Coffee' }] }}
  renderItem={(item) => <Row item={item} />}
  keyExtractor={(item) => item.id}
  itemHeight={58}
/>
```

`Agenda` is an `ExpandableCalendar` over an `AgendaList` in one provider: scrolling the
list moves the calendar, pressing a day scrolls the list. Use `AgendaList` alone, inside
your own `CalendarProvider`, for another layout. Give `itemHeight` when the rows share one
height: the list then opens at, and jumps to, any day at once.

### Timeline

<p align="center">
  <img src="docs/timeline.webp" width="260" alt="Three days side by side against the hours, with all-day events on top" />
</p>

```tsx
<TimelineList
  // start, end and now are minutes from midnight
  events={{ '2026-07-17': [{ id: '1', start: 570, end: 615, title: 'Coffee' }] }}
  today="2026-07-17"
  now={637}
  onEventPress={(event) => open(event)}
/>
```

`Timeline` is one day: an hour grid, events side by side where they overlap, a line for
the current time. `TimelineList` puts one in every page of a `DayPager`. `renderEvent`
replaces the event box, `layoutTimeline` gives the positions to build your own.

```tsx
<TimelineList
  days={3} // 1, 3 or 7 days side by side; a swipe moves by as many
  events={events}
  allDayEvents={[{ id: 'trip', title: 'Trip', start: '2026-07-18', end: '2026-07-19' }]}
  onEventChange={(event, { date, start, end }) => save(event.id, date, start, end)}
  onEventCreate={({ date, start, end }) => add(date, start, end)}
/>
```

With `onEventChange` the events can be edited: long-press one to select it, drag it to
another time or day, drag its top or bottom edge to resize. A long press on an empty spot
calls `onEventCreate`. Times snap to `snapMinutes` (15). All-day events sit in a strip
above the hours, as bars across the days they cover.

A dragged event follows the finger and glides to its slot when it is put down
(`animated={false}` turns that off). On iOS the drag is kept from the navigator's
swipe-back gesture by a small native view; nothing to set up. `animateNextLayout()` is the
same glide for your own changes, e.g. right before you change `days`.

`eventAppearance="tinted"` draws events as a wash of their color behind a bar of it,
instead of a filled block. `gutterLabel` puts a short text (a time zone, say) above the
hours, and `showDays` shows the row of days for a single day too. Up to four days the row
reads "Fri 17" on one line; the time of `now` is written beside its line.

### Smooth while JavaScript is busy

`ExpandableCalendar` opens and closes with React Native's `Animated`, driven from
JavaScript. If `react-native-reanimated` and `react-native-gesture-handler` are installed,
it uses them instead: the drag and the animation then run on the UI thread and keep moving
while JavaScript is busy. Nothing to configure (the calendar brings its own gesture root
view), and neither is required.

### Hooks

```tsx
const calendar = useCalendar({ mode: 'week', selectionMode: 'single' });

<Text>{calendar.title}</Text>
<Button title="Today" disabled={calendar.showsToday} onPress={calendar.goToToday} />
<Button title="Month" onPress={() => calendar.setMode('month')} />
<Calendar {...calendar.props} swipeable />
```

- `useCalendar` holds the visible page, the mode and the selection, and returns `title`,
  `previous`, `next`, `goTo`, `goToToday`, `showsToday` and the `props` to spread.
- `useSelection(mode)` applies the single / multiple / range rules to your own UI.
- `useMonthGrid(month, { firstDay })` returns the days of a month for a fully custom render.
- `useToday()` is today's date, kept current: it changes at midnight and when the app is
  opened again. Every component uses it, so the highlighted day never goes stale.

### Localization

<p align="center">
  <img src="docs/locale.webp" width="260" alt="A month with Spanish month and weekday names" />
</p>

Names come from `Intl` for any BCP 47 tag (`locale="ja-JP"`). To word them yourself, or for
a locale `Intl` lacks, register it. The shape is the one react-native-calendars uses:

```tsx
import { LocaleConfig } from 'react-native-ichie';

LocaleConfig.locales.es = {
  monthNames: ['enero', 'febrero', /* … */],
  monthNamesShort: ['ene', 'feb', /* … */],
  dayNames: ['domingo', 'lunes', /* … */], // Sunday first
  dayNamesShort: ['dom', 'lun', /* … */],
  today: 'Hoy',
};
LocaleConfig.defaultLocale = 'es';
```

A `locale` prop wins over the default. Registered names are used for weekday names, the
header title, `formatMonth` / `formatDate` and accessibility labels.

### Scrolling months

<p align="center">
  <img src="docs/list.webp" width="260" alt="Months in one scrolling list with a range selected across two of them" />
</p>

```tsx
import { CalendarList, CalendarListRef } from 'react-native-ichie';

const ref = useRef<CalendarListRef>(null);

<CalendarList
  ref={ref}
  selectionMode="range"
  onSelectionChange={setRange}
  onVisibleMonthChange={setMonth}
/>;

ref.current?.scrollToMonth('2030-01');
```

A vertical list of months. Only the months near the viewport are mounted, each as one
native view, and every month's position is computed up front, so the list opens at and
jumps to any month without rendering the ones in between. It takes the `Calendar` props
(theme, days, selection, …) plus:

| Prop | Default | |
|---|---|---|
| `initialMonth` | month of today | first month shown |
| `pastMonths` / `futureMonths` | `600` / `600` | how far the list scrolls in each direction |
| `monthHeaderHeight` / `renderMonthHeader` | `44` | header of each month; `0` hides it |
| `monthSpacing` | `16` | space below each month |
| `onVisibleMonthChange` | | topmost month that is mostly visible |

The weekday row is rendered once, above the list. Give the list a bounded height (it uses
`flex: 1`), and do not nest it in a vertical `ScrollView`.

### Your own header

Without `header` the calendar renders the weekday row and the grid, nothing else. A title
and navigation of your own are plain React Native, built with the exported helpers:
`formatMonth`, `formatDate`, `addMonths`, `addDays`, `weekdayNames`, `buildMonthGrid`.

### Main props

| Prop | Default | |
|---|---|---|
| `mode` | `'month'` | `'month'` or `'week'` |
| `month` / `date` | today | `'YYYY-MM'` / `'YYYY-MM-DD'`: where to go. The calendar follows changes, and still turns pages on its own; listen with `onMonthChange` / `onDateChange` |
| `firstDay` | `1` | 0 = Sunday |
| `locale` | device | weekday names and accessibility labels |
| `selectionMode` | `'none'` | `'single'`, `'multiple'`, `'range'` |
| `selection` / `defaultSelection` / `onSelectionChange` | | always an array of dates |
| `minDate` / `maxDate` | | |
| `disabledByDefault` / `disabledWeekdays` | | disable all days (opt in with `disabled: false`), or some weekdays |
| `swipeable` / `header` | `false` | see above |
| `onMonthChange` / `onDateChange` | | visible month / week changed |
| `showOutsideDays` / `fixedWeeks` | `true` / `false` | |
| `cellHeight` / `gap` | `'square'` / `0` | |
| `renderer` | `'auto'` | `'native'`, `'js'` |
| `renderDay` | | custom React content for the days it returns something for; return `null` for the rest |
| `renderWeekday`, `weekdayFormat`, `weekdayStyle`, `showWeekdays` | | |
| `onDayPress` / `onDayLongPress` | | |
| `columns` | `7` | days per row of a month; other values drop the weekday layout |
| `showWeekNumbers` / `weekNumberStyle` | `false` | ISO week number beside each row |
| `allowSelectionOutOfRange` | `false` | days outside `minDate`–`maxDate` stay pressable |
| `width` | measured | set it when the parent knows the width, to draw on the first frame |

## Skills for coding agents

The package comes with five skills that teach a coding agent (Claude Code, Cursor, Codex
and others) to set it up and use it:

| Skill | Covers |
|---|---|
| `ichie-setup` | installing it in your app: checks the project, installs, rebuilds, adds a first calendar |
| `ichie` | which component to use, the rules, common mistakes |
| `ichie-design` | cells, themes, palettes |
| `ichie-schedule` | timelines, editing, recurrence, time zones |
| `ichie-migrate` | moving from react-native-calendars |

Install them with the [skills CLI](https://github.com/vercel-labs/skills), which asks
which agents to set them up for:

```bash
npx skills add Eronred/react-native-ichie
```

With the skills installed, the agent can do the setup for you. Ask it, for example:

```
Set up react-native-ichie in this app and add a month calendar to the home screen.
```

They also ship inside the npm package, in `node_modules/react-native-ichie/skills/`, so
they always match the version you have installed.

## Example

`example/` is an Expo Router app with native tabs and native stack headers:

- **Looks**: full-screen designs built from the calendar (agenda grid with filters, poster,
  dark day timeline, planner that pulls open into a month, progress week, a mood
  month five days to a row). They share one set of sample events that you can add to,
  tick off and remove.
- **Components**: one page per component or feature (range selection, `ExpandableCalendar`
  with a `DayPager`, periods and week numbers, `Agenda`, `TimelineList`, `useCalendar`,
  localization, `CalendarList` both ways), and a benchmark.
- **Settings**: a right-to-left switch, and a reset for the sample data.

```bash
cd example
npm install
npx expo run:ios      # or run:android, or: npx expo start --web
```

## Performance

The example has a benchmark page (Components → Benchmark). It mounts 12 months with a dot
on every day, five times per renderer, and reports the median. On an iPhone 17 simulator,
release build:

<p align="center">
  <img src="docs/benchmark.svg" width="820" alt="Time to show 12 months, in milliseconds, React render then on screen. react-native-ichie: 14 and 33. react-native-calendars: 115 and 133." />
</p>

| | React render | On screen |
|---|---|---|
| Native renderer | 14 ms | 33 ms |
| `renderDay` on 4 days a month | 18 ms | 33 ms |
| `renderDay` on every day | 39 ms | 67 ms |
| React renderer (`renderer="js"`) | 72 ms | 100 ms |
| react-native-calendars | 115 ms | 133 ms |

"On screen" is two frames after the commit, so about 33 ms of it is the wait itself. The
page also opens an `ExpandableCalendar` while the JavaScript thread is blocked for three
seconds, to show whether the animation depends on it. Run it on your own device: a
simulator is not a phone.

## Contributing

Issues and pull requests are welcome. For anything larger than a fix, open an issue first
so the approach can be agreed before you write it.

```bash
git clone https://github.com/Eronred/react-native-ichie.git
cd react-native-ichie
npm install
npm test          # unit tests of the core, the hooks and the header
npm run lint
npx tsc --noEmit
```

To see a change, run the example (`cd example && npm install && npx expo run:ios`). It
uses the library's source directly, so edits to `src/` show up on reload; edits to `ios/`
or `android/` need a rebuild.

A few things keep the library what it is:

- **One description, three renderers.** A cell is described once in TypeScript and drawn
  by `ios/IchieGridView.swift`, `android/.../IchieGridView.kt` and `src/JsGrid.tsx`. A
  change to how a day looks belongs in all three, and they should draw the same thing.
- **Logic lives in `src/core`.** Dates, grids, selection, recurrence and timeline layout
  are pure functions with tests. New rules go there, with a test, not into a component.
- **Dates are strings.** `'YYYY-MM-DD'` and `'YYYY-MM'`, never `Date`, in every prop and
  callback.
- **Say what you ran.** In the pull request, name the devices or simulators you checked
  the change on, and what you did not check.

When you add or rename a prop, update this README and the matching file in `skills/`.

### Releasing

Open Actions → Release → Run workflow on `main` and choose `patch`, `minor` or `major`.
The workflow runs the checks, raises the version, writes the `CHANGELOG.md` section from
the pull requests merged since the last release, commits that to `main`, publishes to npm,
tags the commit and writes the GitHub release. Write the section for the next version by
hand beforehand if you want your own words: an existing section is kept.

It needs an `NPM_TOKEN` secret in the repository. A version that was never published (the
first release, or a run that stopped half way) is released as it is.

## License

MIT
