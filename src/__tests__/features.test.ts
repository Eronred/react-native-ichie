import { agendaLayout } from '../AgendaList';
import { buildMonthListLayout } from '../CalendarList';
import { PAGER_RANGE, needsNewOrigin } from '../InfinitePager';
import { weekNumberOf } from '../core/date';
import { buildMonthFlow, monthRows } from '../core/grid';
import { periodMarks } from '../core/periods';
import { formatHour, layoutTimeline } from '../core/timeline';
import { buildGridModel } from '../model';

const base = {
  mode: 'month' as const,
  month: '2026-07',
  date: '2026-07-17',
  firstDay: 1,
  locale: 'en-US',
  today: '2026-07-17',
  showOutsideDays: true,
  fixedWeeks: false,
  selectionMode: 'none' as const,
  selection: [],
};

describe('week numbers', () => {
  it('follows ISO 8601', () => {
    expect(weekNumberOf('2026-01-01')).toBe(1); // a Thursday
    expect(weekNumberOf('2026-07-17')).toBe(29);
    expect(weekNumberOf('2026-12-31')).toBe(53);
    expect(weekNumberOf('2027-01-03')).toBe(53); // Sunday still in the last week of 2026
    expect(weekNumberOf('2027-01-04')).toBe(1);
    expect(weekNumberOf('2024-12-30')).toBe(1); // Monday of week 1 of 2025
  });
});

describe('columns', () => {
  it('flows the days of the month alone', () => {
    const days = buildMonthFlow('2026-02', 5);
    expect(days).toHaveLength(28);
    expect(days[0]).toMatchObject({ date: '2026-02-01', column: 0, outside: false });
    expect(days[6].column).toBe(1);
    expect(monthRows('2026-02', { columns: 5 })).toBe(6);
    expect(monthRows('2026-07', { columns: 5 })).toBe(7);
    expect(monthRows('2026-07', { firstDay: 1 })).toBe(5);
  });
  it('builds a model with that many columns', () => {
    const model = buildGridModel({ ...base, columns: 5 });
    expect(model.columns).toBe(5);
    expect(model.rows).toBe(7);
    expect(model.cells).toHaveLength(31);
    expect(model.cells.some((cell) => cell.isOutside)).toBe(false);
  });
  it('keeps a week at 7 columns', () => {
    const model = buildGridModel({ ...base, mode: 'week', columns: 5 });
    expect(model.columns).toBe(7);
    expect(model.cells).toHaveLength(7);
  });
});

describe('model', () => {
  const cell = (model: ReturnType<typeof buildGridModel>, date: string) =>
    model.cells.find((c) => c.date === date)!;

  it('lets out-of-range days be pressed only when asked', () => {
    const range = { ...base, minDate: '2026-07-10', maxDate: '2026-07-20' };
    const strict = buildGridModel(range);
    expect(cell(strict, '2026-07-05')).toMatchObject({ isDisabled: true, pressable: false });
    expect(cell(strict, '2026-07-15')).toMatchObject({ isDisabled: false, pressable: true });

    const loose = buildGridModel({
      ...range,
      allowSelectionOutOfRange: true,
      days: { '2026-07-06': { disabled: true } },
    });
    expect(cell(loose, '2026-07-05')).toMatchObject({ isDisabled: true, pressable: true });
    // Disabled for its own reason, not only for being out of range.
    expect(cell(loose, '2026-07-06').pressable).toBe(false);
  });
  it('never makes a hidden day pressable', () => {
    const model = buildGridModel({ ...base, showOutsideDays: false });
    expect(cell(model, '2026-06-29')).toMatchObject({ hidden: true, pressable: false });
  });
  it('captions a day with its own text or the weekday', () => {
    const model = buildGridModel({
      ...base,
      theme: { day: { showWeekday: true } },
      days: { '2026-07-17': { caption: 'now' } },
    });
    expect(cell(model, '2026-07-17').caption).toBe('now');
    expect(cell(model, '2026-07-16').caption).toBe('Thu');
    expect(cell(buildGridModel(base), '2026-07-16').caption).toBe('');
  });
});

describe('periodMarks', () => {
  it('marks where each day sits in its period', () => {
    const marks = periodMarks([{ start: '2026-07-01', end: '2026-07-03', color: 'red' }]);
    expect(marks['2026-07-01'].periods).toEqual([{ color: 'red', position: 'start' }]);
    expect(marks['2026-07-02'].periods[0].position).toBe('middle');
    expect(marks['2026-07-03'].periods[0].position).toBe('end');
    expect(marks['2026-07-04']).toBeUndefined();
  });
  it('keeps every period in its own row', () => {
    const marks = periodMarks([
      { start: '2026-07-01', end: '2026-07-02', color: 'red' },
      { start: '2026-07-02', end: '2026-07-03', color: 'blue' },
      { start: '2026-07-05', end: '2026-07-05', color: 'green' },
    ]);
    expect(marks['2026-07-02'].periods.map((p) => p.color)).toEqual(['red', 'blue']);
    expect(marks['2026-07-03'].periods).toEqual([
      { color: 'transparent', position: 'single' },
      { color: 'blue', position: 'end' },
    ]);
    expect(marks['2026-07-05'].periods[2]).toEqual({ color: 'green', position: 'single' });
  });
});

describe('timeline layout', () => {
  const event = (id: string, start: number, end: number) => ({ id, start, end, title: id });
  const byId = (boxes: ReturnType<typeof layoutTimeline>) =>
    Object.fromEntries(boxes.map((b) => [b.event.id, [b.column, b.columns]]));

  it('gives events that do not overlap the full width', () => {
    expect(byId(layoutTimeline([event('a', 60, 120), event('b', 120, 180)]))).toEqual({
      a: [0, 1],
      b: [0, 1],
    });
  });
  it('puts overlapping events side by side', () => {
    const boxes = layoutTimeline([event('a', 60, 180), event('b', 90, 150), event('c', 100, 160)]);
    expect(byId(boxes)).toEqual({ a: [0, 3], b: [1, 3], c: [2, 3] });
  });
  it('reuses a column that became free inside a group', () => {
    const boxes = layoutTimeline([event('a', 60, 240), event('b', 60, 120), event('c', 120, 180)]);
    expect(byId(boxes)).toEqual({ a: [0, 2], b: [1, 2], c: [1, 2] });
  });
  it('treats a very short event as a quarter of an hour', () => {
    const boxes = layoutTimeline([event('a', 60, 60), event('b', 70, 100)]);
    expect(byId(boxes)).toEqual({ a: [0, 2], b: [1, 2] });
  });
  it('formats hours', () => {
    expect(formatHour(9)).toBe('09:00');
    expect(formatHour(24)).toBe('00:00');
    expect(formatHour(0, true)).toBe('12 AM');
    expect(formatHour(13, true)).toBe('1 PM');
  });
});

describe('month list side by side', () => {
  it('makes every month one page wide', () => {
    const layout = buildMonthListLayout({
      firstMonth: '2026-01',
      count: 3,
      width: 350,
      firstDay: 1,
      fixedWeeks: false,
      cellHeight: 'square',
      gap: 0,
      monthHeaderHeight: 44,
      monthSpacing: 16,
      pageWidth: 390,
    });
    expect(layout.lengths).toEqual([390, 390, 390]);
    expect(layout.offsets).toEqual([0, 390, 780]);
  });
});

describe('agenda layout', () => {
  it('places a header, the items and an empty footer per section', () => {
    expect(agendaLayout([2, 1], 50, 30)).toEqual([
      { length: 30, offset: 0 },
      { length: 50, offset: 30 },
      { length: 50, offset: 80 },
      { length: 0, offset: 130 },
      { length: 30, offset: 130 },
      { length: 50, offset: 160 },
      { length: 0, offset: 210 },
    ]);
  });
});

describe('pager origin', () => {
  it('moves before the last pages on either side, and not earlier', () => {
    expect(needsNewOrigin(0)).toBe(false);
    expect(needsNewOrigin(PAGER_RANGE - 3)).toBe(false);
    expect(needsNewOrigin(PAGER_RANGE - 2)).toBe(true);
    expect(needsNewOrigin(-(PAGER_RANGE - 2))).toBe(true);
  });
});
