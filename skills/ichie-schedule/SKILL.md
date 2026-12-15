---
name: ichie-schedule
description: Build day, multi-day and week schedules with the Timeline components of react-native-ichie. Use for an hour grid with events, days side by side, all-day events, dragging or resizing events, creating events by long press, a "now" line, recurring events or time zones.
---

# Timelines and schedules

`Timeline` is one page of hours; `TimelineList` pages it sideways by day, by several days
or by week. Times are **minutes from midnight** (09:30 is 570), dates are `'YYYY-MM-DD'`.

```tsx
import { TimelineList } from 'react-native-ichie';

<TimelineList
  days={3} // days side by side; 7 is a week that starts on firstDay
  date={date}
  onDateChange={setDate}
  events={eventsByDate} // { '2026-07-17': [{ id, start, end, title, subtitle?, color? }] }
  allDayEvents={[{ id: 'trip', title: 'Trip', start: '2026-07-18', end: '2026-07-19' }]}
  today={today}
  now={nowMinutes}
  startHour={6}
  endHour={22}
  eventAppearance="tinted" // a wash of the color behind a bar of it; default 'filled'
  gutterLabel="GMT-5"
  onEventPress={open}
/>;
```

Inside a `CalendarProvider`, leave `date` out: the list follows the calendar above it.

Also: `hourHeight` (default 60), `initialHour` (default an hour before the first event),
`maxAllDayRows` (default 3, the rest counts as "+N"), `onAllDayPress`, `onDatePress` (a
day in the row of days), `onBackgroundPress(minutes, date)`, `showDays`, `locale`.
`formatMinutes(570)` gives `'09:30'`.

A single `Timeline` takes `events` for one day, or `columns` (one per day, each with its
own events) to draw days side by side without paging.

## Editing

Give `onEventChange` and the events become editable: a long press picks an event up and
the same finger drags it to another time or day; once selected, its top and bottom edge
resize it. A long press on an empty spot calls `onEventCreate`.

```tsx
<TimelineList
  events={events}
  onEventChange={(event, { date, start, end }) => save(event.id, date, start, end)}
  onEventCreate={({ date, start, end }) => add(date, start, end)}
  snapMinutes={15}
  minDuration={15}
  createDuration={60} // length of the slot onEventCreate gets
/>
```

- The callback fires once, when the finger lifts, and only if something changed. You
  store the change; the timeline does not keep its own copy.
- `events` must be a new object when the data changes and the same object when it does
  not (`useMemo` over your store).
- `onDragChange(dragging)` tells you to stop a parent sheet or pager of your own.
  `TimelineList` stops its own paging, and on iOS keeps the navigator's swipe-back
  gesture from taking the drag.
- With `onEventChange`, `onEventLongPress` is not called.

## Motion

A dropped event glides to its slot (`animated={false}` turns it off). Call
`animateNextLayout()` right before your own state change, such as switching `days`, to get
the same glide; give `TimelineList` a `key` per number of days so a new view fades in.

## Your own event box

`renderEvent(event, { width, height })` replaces the content of a box; position and size
stay the timeline's. For a fully custom layout, `layoutTimeline(events)` returns each
event's column among the overlapping ones, and `layoutAllDay(events, dates, maxRows)`
the bars of the strip. `moveEvent`, `resizeEvent` and `snapMinutes` are the rules the
timeline's own dragging uses, for a drag you build yourself.

## Recurrence and time zones

Pure functions; expand before you pass events in.

```ts
expandRecurrence('2026-07-13', { frequency: 'weekly', interval: 2, weekdays: [1, 4] },
  windowStart, windowEnd); // dates inside the window
parseRRule('FREQ=MONTHLY;INTERVAL=3;COUNT=4'); formatRRule(rule);

todayIn('Asia/Tokyo');
minutesInTimeZone(Date.now(), 'Europe/Berlin'); // for `now`
zonedInstant('2026-07-17', 9 * 60, 'America/New_York'); // epoch ms
```

Expand only the visible window (the page's days plus one page each side), not years.

## Mistakes to avoid

- Passing `Date` objects or ISO times: convert to minutes and date strings first.
- An event with `end <= start`: give it at least `minDuration`.
- Putting a `TimelineList` in a vertical `ScrollView`: it scrolls by itself and needs a
  bounded height (`flex: 1` in a sized parent).
- Recomputing `now` every render: update it once a minute.
- Hiding the day row for one day by accident: with a single day it is hidden unless
  `showDays` is set.
