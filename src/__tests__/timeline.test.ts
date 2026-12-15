import {
  formatMinutes,
  layoutAllDay,
  moveEvent,
  resizeEvent,
  slotAt,
  snapMinutes,
} from '../core/timeline';

const DAY = { start: 0, end: 1440 };
const WORK = { start: 480, end: 1080 };

describe('timeline editing', () => {
  it('snaps minutes to a step', () => {
    expect(snapMinutes(547, 15)).toBe(540);
    expect(snapMinutes(548, 15)).toBe(555);
    expect(snapMinutes(-8, 15)).toBe(-15);
    expect(snapMinutes(12.4, 0)).toBe(12);
  });

  it('moves an event by whole steps and keeps its length', () => {
    expect(moveEvent({ start: 540, end: 600 }, 22, DAY, 15)).toEqual({ start: 555, end: 615 });
    expect(moveEvent({ start: 540, end: 600 }, -70, DAY, 15)).toEqual({ start: 465, end: 525 });
  });

  it('puts a moved event that was off the grid on it', () => {
    expect(moveEvent({ start: 547, end: 577 }, 30, DAY, 15)).toEqual({ start: 570, end: 600 });
  });

  it('leaves an event alone when dragged less than half a step', () => {
    expect(moveEvent({ start: 547, end: 577 }, 7, DAY, 15)).toEqual({ start: 547, end: 577 });
    expect(resizeEvent({ start: 547, end: 577 }, 'end', -7, DAY, 15, 15)).toEqual({
      start: 547,
      end: 577,
    });
  });

  it('keeps a moved event inside the hours shown', () => {
    expect(moveEvent({ start: 540, end: 600 }, -300, WORK, 15)).toEqual({ start: 480, end: 540 });
    expect(moveEvent({ start: 540, end: 600 }, 900, WORK, 15)).toEqual({ start: 1020, end: 1080 });
    // Longer than the hours shown: it starts with them.
    expect(moveEvent({ start: 0, end: 900 }, 60, WORK, 15)).toEqual({ start: 480, end: 1380 });
  });

  it('resizes one edge and leaves the other', () => {
    expect(resizeEvent({ start: 540, end: 600 }, 'end', 40, DAY, 15, 15)).toEqual({
      start: 540,
      end: 645,
    });
    expect(resizeEvent({ start: 540, end: 600 }, 'start', -40, DAY, 15, 15)).toEqual({
      start: 495,
      end: 600,
    });
  });

  it('never resizes below the shortest length or past the hours shown', () => {
    expect(resizeEvent({ start: 540, end: 600 }, 'end', -200, DAY, 15, 30)).toEqual({
      start: 540,
      end: 570,
    });
    expect(resizeEvent({ start: 540, end: 600 }, 'start', 200, DAY, 15, 30)).toEqual({
      start: 570,
      end: 600,
    });
    expect(resizeEvent({ start: 540, end: 600 }, 'end', 900, WORK, 15, 15).end).toBe(1080);
    expect(resizeEvent({ start: 540, end: 600 }, 'start', -900, WORK, 15, 15).start).toBe(480);
  });

  it('starts a new slot on the step at or before the point', () => {
    expect(slotAt(559, 60, DAY, 15)).toEqual({ start: 555, end: 615 });
    expect(slotAt(540, 30, DAY, 15)).toEqual({ start: 540, end: 570 });
  });

  it('keeps a new slot inside the hours shown', () => {
    expect(slotAt(1070, 60, WORK, 15)).toEqual({ start: 1020, end: 1080 });
    expect(slotAt(100, 60, WORK, 15)).toEqual({ start: 480, end: 540 });
  });

  it('formats minutes', () => {
    expect(formatMinutes(555)).toBe('09:15');
    expect(formatMinutes(1440)).toBe('00:00');
    expect(formatMinutes(555, true)).toBe('9:15 AM');
    expect(formatMinutes(750, true)).toBe('12:30 PM');
    expect(formatMinutes(5, true)).toBe('12:05 AM');
  });
});

describe('all-day layout', () => {
  const WEEK = [
    '2026-07-13',
    '2026-07-14',
    '2026-07-15',
    '2026-07-16',
    '2026-07-17',
    '2026-07-18',
    '2026-07-19',
  ];
  const event = (id: string, start?: string, end?: string) => ({ id, title: id, start, end });
  const place = (layout: ReturnType<typeof layoutAllDay>) =>
    Object.fromEntries(layout.bars.map((b) => [b.event.id, [b.row, b.column, b.span]]));

  it('spans the days an event covers', () => {
    const layout = layoutAllDay(
      [event('trip', '2026-07-14', '2026-07-16'), event('day', '2026-07-18')],
      WEEK
    );
    expect(place(layout)).toEqual({ trip: [0, 1, 3], day: [0, 5, 1] });
    expect(layout.rows).toBe(1);
    expect(layout.more).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it('cuts an event at the edges of the days shown and drops the ones outside', () => {
    const layout = layoutAllDay(
      [
        event('before', '2026-07-01', '2026-07-14'),
        event('after', '2026-07-18', '2026-08-02'),
        event('gone', '2026-07-01', '2026-07-12'),
        event('all', '2026-06-01', '2026-09-01'),
      ],
      WEEK
    );
    expect(place(layout)).toEqual({ all: [0, 0, 7], before: [1, 0, 2], after: [1, 5, 2] });
  });

  it('stacks overlapping events, the longer one on top', () => {
    const layout = layoutAllDay(
      [
        event('short', '2026-07-13'),
        event('long', '2026-07-13', '2026-07-15'),
        event('next', '2026-07-14'),
      ],
      WEEK
    );
    expect(place(layout)).toEqual({ long: [0, 0, 3], short: [1, 0, 1], next: [1, 1, 1] });
    expect(layout.rows).toBe(2);
  });

  it('counts what does not fit per day and gives up the last row for it', () => {
    const events = ['a', 'b', 'c', 'd'].map((id) => event(id, '2026-07-13', '2026-07-14'));
    const layout = layoutAllDay([...events, event('e', '2026-07-19')], WEEK, 3);
    expect(Object.keys(place(layout))).toEqual(['a', 'b', 'e']);
    expect(layout.rows).toBe(3);
    expect(layout.more).toEqual([2, 2, 0, 0, 0, 0, 0]);
  });

  it('shows every row when they fit exactly', () => {
    const events = ['a', 'b', 'c'].map((id) => event(id, '2026-07-13'));
    const layout = layoutAllDay(events, WEEK, 3);
    expect(layout.bars).toHaveLength(3);
    expect(layout.more[0]).toBe(0);
  });

  it('puts every event on a day without a date, and an event without dates on every day', () => {
    const undated = layoutAllDay([event('a', '2026-01-01'), event('b')], [undefined]);
    expect(place(undated)).toEqual({ a: [0, 0, 1], b: [1, 0, 1] });
    expect(place(layoutAllDay([event('b')], WEEK))).toEqual({ b: [0, 0, 7] });
  });
});
