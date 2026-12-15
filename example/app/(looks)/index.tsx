import { ExampleLink, ExampleList } from '../../lib/ui';

const LOOKS: readonly ExampleLink[] = [
  {
    href: '/agenda',
    title: 'Agenda grid',
    note: 'Event titles inside each day, filtered by calendar',
  },
  { href: '/poster', title: 'Poster', note: 'Big type over a grid of plain circles' },
  { href: '/day', title: 'Day timeline', note: 'Dark week strip with a custom day cell' },
  {
    href: '/planner',
    title: 'Planner',
    note: 'Week that pulls open into a month, over a timeline',
  },
  {
    href: '/mood',
    title: 'Mood',
    note: 'A month that ignores weekdays, laid out by hand from useMonthGrid',
  },
  { href: '/progress', title: 'Progress week', note: 'Each day filled to its completion level' },
];

export default function Looks() {
  return <ExampleList items={LOOKS} />;
}
