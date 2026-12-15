import { buildYearGrid } from '../core/grid';
import { dragSelection } from '../core/selection';
import { buildGridModel } from '../model';
import { DARK_PALETTE, LIGHT_PALETTE, composeThemes, paletteTheme } from '../theme';

describe('composeThemes', () => {
  it('merges `day` key by key and replaces states as a whole', () => {
    const theme = composeThemes(
      { day: { textColor: 'red', fontSize: 12 }, today: { shape: 'circle', borderWidth: 2 } },
      { day: { fontSize: 20 }, today: { textColor: 'blue' } }
    );
    expect(theme.day).toEqual({ textColor: 'red', fontSize: 20 });
    expect(theme.today).toEqual({ textColor: 'blue' });
  });

  it('keeps the variants of every theme', () => {
    const theme = composeThemes({ variants: { a: { opacity: 0.5 } } }, { variants: { b: {} } });
    expect(Object.keys(theme.variants ?? {})).toEqual(['a', 'b']);
  });
});

describe('paletteTheme', () => {
  it('takes every color from the palette', () => {
    expect(paletteTheme(DARK_PALETTE).day?.textColor).toBe(DARK_PALETTE.text);
    expect(paletteTheme(LIGHT_PALETTE).selected?.backgroundColor).toBe(LIGHT_PALETTE.accent);
  });
});

describe('font scale', () => {
  const input = {
    mode: 'month',
    month: '2026-07',
    date: '2026-07-17',
    firstDay: 1,
    showOutsideDays: true,
    fixedWeeks: false,
    selectionMode: 'none',
    selection: [],
  } as const;

  it('multiplies the text sizes of a cell and nothing else', () => {
    const plain = buildGridModel(input).styles[0];
    const scaled = buildGridModel({ ...input, fontScale: 1.5 }).styles[0];
    expect(scaled.fontSize).toBe(plain.fontSize * 1.5);
    expect(scaled.captionFontSize).toBe(plain.captionFontSize * 1.5);
    expect(scaled.dotSize).toBe(plain.dotSize);
  });
});

describe('dragSelection', () => {
  it('makes a range in either direction', () => {
    expect(dragSelection('range', [], '2026-07-10', '2026-07-08')).toEqual([
      '2026-07-08',
      '2026-07-10',
    ]);
  });

  it('adds the days passed to a multiple selection', () => {
    expect(dragSelection('multiple', ['2026-07-01'], '2026-07-10', '2026-07-12')).toEqual([
      '2026-07-01',
      '2026-07-10',
      '2026-07-11',
      '2026-07-12',
    ]);
  });

  it('follows the finger in single mode', () => {
    expect(dragSelection('single', ['2026-07-01'], '2026-07-10', '2026-07-12')).toEqual([
      '2026-07-12',
    ]);
  });
});

describe('buildYearGrid', () => {
  const grid = buildYearGrid(2026, { firstDay: 1 });

  it('lays three months side by side with a free column between them', () => {
    expect(grid.columns).toBe(23);
    expect(grid.days).toHaveLength(4 * 8 * 23);
    expect(grid.titles[4]).toEqual({ month: '2026-05', row: 8, column: 8 });
  });

  it('holds every day of the year exactly once', () => {
    const dates = grid.days.filter((day) => day !== null).map((day) => day.date);
    expect(dates).toHaveLength(365);
    expect(new Set(dates).size).toBe(365);
  });

  it('puts a day under its weekday', () => {
    // 1 July 2026 is a Wednesday: third column of the first month of the third band.
    const index = grid.days.findIndex((day) => day?.date === '2026-07-01');
    expect(index % 23).toBe(2);
    expect(Math.floor(index / 23)).toBe(16 + 2);
  });

  it('turns empty slots into hidden cells', () => {
    const model = buildGridModel({
      mode: 'month',
      month: '2026-01',
      date: '2026-01-01',
      firstDay: 1,
      showOutsideDays: false,
      fixedWeeks: false,
      selectionMode: 'none',
      selection: [],
      grid,
    });
    expect(model.columns).toBe(23);
    expect(model.cells.filter((cell) => !cell.hidden)).toHaveLength(365);
  });
});
