import { ExampleLink, ExampleList } from '../../lib/ui';

const COMPONENTS: readonly ExampleLink[] = [
  {
    href: '/components/benchmark',
    title: 'Benchmark',
    note: 'Time to show 12 months, against react-native-calendars',
  },
  {
    href: '/components/remote',
    title: 'Remote data',
    note: 'Days fetched from the network for each month shown',
  },
  {
    href: '/components/theme',
    title: 'Themes',
    note: 'CalendarThemeProvider: dark mode, palette, text size',
  },
  {
    href: '/components/cells',
    title: 'Cell content',
    note: 'Progress arcs, pictures, drag to select, haptics',
  },
  { href: '/components/year', title: 'Year', note: 'YearView: twelve months in one view' },
  {
    href: '/components/week',
    title: 'Days side by side',
    note: 'TimelineList: 1, 3 or 7 days, all-day events, editing',
  },
  {
    href: '/components/picker',
    title: 'Date picker',
    note: 'DatePickerModal, recurrence and time zones',
  },
  {
    href: '/components/range',
    title: 'Range picker',
    note: 'Calendar: header, swiping, range selection',
  },
  {
    href: '/components/expandable',
    title: 'Expandable',
    note: 'ExpandableCalendar: drag the knob, week ⇄ month',
  },
  {
    href: '/components/hook',
    title: 'useCalendar',
    note: 'Your own header and controls around a calendar',
  },
  {
    href: '/components/locale',
    title: 'Localization',
    note: 'Registered names (LocaleConfig) and Intl locales',
  },
  { href: '/components/list', title: 'Month list', note: 'CalendarList: scrolling months' },
  {
    href: '/components/horizontal',
    title: 'Months side by side',
    note: 'CalendarList: horizontal, paged, week numbers',
  },
  {
    href: '/components/periods',
    title: 'Periods',
    note: 'Period bands, week numbers, loading, out-of-range presses',
  },
  {
    href: '/components/agenda',
    title: 'Agenda',
    note: 'Agenda: calendar and list of days in step',
  },
  {
    href: '/components/timeline',
    title: 'Timeline',
    note: 'CalendarProvider, week strip and TimelineList',
  },
];

export default function Components() {
  return <ExampleList items={COMPONENTS} />;
}
