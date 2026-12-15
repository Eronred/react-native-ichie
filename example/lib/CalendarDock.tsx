export interface DockView<K extends string = string> {
  key: K;
  label: string;
  /** An SF Symbol. */
  icon: string;
}

export interface CalendarDockProps<K extends string = string> {
  /** In the order of the menu, top to bottom. */
  views: readonly DockView<K>[];
  view: K;
  onViewChange: (view: K) => void;
  onToday: () => void;
  onMonth: () => void;
  onCreate: () => void;
  /** Space under the buttons, e.g. the home indicator. */
  bottomInset: number;
}

/** The buttons that float over the calendar. They are native on iOS; elsewhere the page has its own. */
export function CalendarDock<K extends string>(_props: CalendarDockProps<K>) {
  return null;
}
