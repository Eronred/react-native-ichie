import { DateString, addDays } from './date';

export type SelectionMode = 'none' | 'single' | 'multiple' | 'range';

/**
 * Selection is always an array of dates:
 * - single:   [] | [date]
 * - multiple: any number of dates
 * - range:    [] | [start] | [start, end]
 */
export type Selection = readonly DateString[];

/** A range of days, both ends included. One day is a range with equal ends. */
export interface DateRange {
  start: DateString;
  end: DateString;
}

/** The range a selection covers from its first to its last day, or null when it is empty. */
export function selectionRange(selection: Selection): DateRange | null {
  if (selection.length === 0) return null;
  return { start: selection[0], end: selection[selection.length - 1] };
}

/** A range as a 'range' selection: `[start, end]`, or `[]` for no range. */
export function rangeSelection(range: DateRange | null | undefined): Selection {
  return range ? [range.start, range.end] : [];
}

export function nextSelection(
  mode: SelectionMode,
  current: Selection,
  pressed: DateString
): Selection {
  switch (mode) {
    case 'none':
      return current;
    case 'single':
      return current.length === 1 && current[0] === pressed ? [] : [pressed];
    case 'multiple':
      return current.includes(pressed)
        ? current.filter((d) => d !== pressed)
        : [...current, pressed].sort();
    case 'range': {
      if (current.length !== 1) return [pressed];
      const start = current[0];
      if (pressed === start) return [start, start];
      return pressed < start ? [pressed, start] : [start, pressed];
    }
  }
}

/**
 * The selection while a finger drags from `anchor` to `current`. `base` is what was
 * selected when the drag began: 'multiple' adds the days passed to it.
 */
export function dragSelection(
  mode: SelectionMode,
  base: Selection,
  anchor: DateString,
  current: DateString
): Selection {
  const [from, to] = anchor <= current ? [anchor, current] : [current, anchor];
  switch (mode) {
    case 'none':
      return base;
    case 'single':
      return [current];
    case 'range':
      return [from, to];
    case 'multiple': {
      const days = new Set(base);
      for (let day = from; day <= to; day = addDays(day, 1)) days.add(day);
      return [...days].sort();
    }
  }
}

export type SelectionState = 'none' | 'selected' | 'rangeStart' | 'rangeMiddle' | 'rangeEnd';

export function selectionStateOf(
  mode: SelectionMode,
  selection: Selection,
  date: DateString
): SelectionState {
  if (mode === 'none' || selection.length === 0) return 'none';
  if (mode === 'range') {
    const start = selection[0];
    const end = selection[1];
    if (end === undefined || end === start) return date === start ? 'selected' : 'none';
    if (date === start) return 'rangeStart';
    if (date === end) return 'rangeEnd';
    return date > start && date < end ? 'rangeMiddle' : 'none';
  }
  return selection.includes(date) ? 'selected' : 'none';
}
