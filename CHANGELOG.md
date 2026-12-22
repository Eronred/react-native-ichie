# Changelog

Each release has a section headed by its version. The release workflow writes a missing
section from the pull requests merged since the last release, and copies the section
into the GitHub release.

## 0.1.1

- Find the app's fonts, and let lines have a font and weight of their own (#1)

## 0.1.0

First release.

- `Calendar`, `ExpandableCalendar`, `CalendarList`, `YearView`, `DayPager`, `DatePicker`
  and `DatePickerModal`, `Agenda` and `AgendaList`, `Timeline` and `TimelineList`.
- The grid is drawn by one native view on iOS and Android, with a React renderer where
  the native module is not available.
- Themes, palettes, dark mode and text scaling through `CalendarThemeProvider`.
- Single, multiple and range selection, also by dragging.
- Timeline events that can be moved, resized and created by touch.
- Recurrence, time zones and localization helpers.
- Skills for coding agents in `skills/`.
