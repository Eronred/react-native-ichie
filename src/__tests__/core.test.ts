import { buildMonthListLayout } from '../CalendarList';
import {
  addDays,
  addMonths,
  daysInMonth,
  diffDays,
  diffMonths,
  isValidDate,
  startOfWeek,
  todayString,
  weekdayOf,
} from '../core/date';
import { buildMonthGrid, buildWeek, monthRowCount } from '../core/grid';
import {
  LocaleConfig,
  formatDate,
  formatMonth,
  localeLabel,
  registerLocale,
  weekdayNames,
} from '../core/locale';
import { nextSelection, rangeSelection, selectionRange, selectionStateOf } from '../core/selection';
import { buildGridModel } from '../model';
import { anchorFor, focusIn, pageTitle, pagesBetween, stepAnchor, weekRowOf } from '../paging';

describe('date', () => {
  it('knows weekdays', () => {
    expect(weekdayOf('1970-01-01')).toBe(4);
    expect(weekdayOf('2026-07-02')).toBe(4); // Thursday
    expect(weekdayOf('2024-02-29')).toBe(4);
    expect(weekdayOf('1969-12-28')).toBe(0);
  });
  it('adds days across months, years and leap days', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2023-02-28', 1)).toBe('2023-03-01');
    expect(addDays('2025-12-31', 1)).toBe('2026-01-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(diffDays('2026-03-01', '2026-02-01')).toBe(28);
  });
  it('is not affected by DST', () => {
    // US spring-forward 2026-03-08 and EU fall-back 2026-10-25
    expect(addDays('2026-03-07', 1)).toBe('2026-03-08');
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26');
  });
  it('adds months', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-07', -19)).toBe('2024-12');
    expect(addMonths('2026-07-15', 1)).toBe('2026-08');
  });
  it('knows month lengths', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2100, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(2026, 7)).toBe(31);
  });
  it('validates', () => {
    expect(isValidDate('2026-02-29')).toBe(false);
    expect(isValidDate('2024-02-29')).toBe(true);
    expect(isValidDate('2026-7-2')).toBe(false);
  });
  it('finds week starts', () => {
    expect(startOfWeek('2026-07-02', 1)).toBe('2026-06-29');
    expect(startOfWeek('2026-07-02', 0)).toBe('2026-06-28');
    expect(startOfWeek('2026-06-29', 1)).toBe('2026-06-29');
    expect(startOfWeek('2026-07-02', 6)).toBe('2026-06-27');
  });
  it('formats today from local time', () => {
    expect(todayString(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('grid', () => {
  it('builds July 2026 starting Monday', () => {
    const g = buildMonthGrid('2026-07', { firstDay: 1 });
    expect(g).toHaveLength(35);
    expect(g[0]).toMatchObject({ date: '2026-06-29', outside: true, column: 0 });
    expect(g[2]).toMatchObject({ date: '2026-07-01', outside: false, day: 1 });
    expect(g[34].date).toBe('2026-08-02');
  });
  it('builds July 2026 starting Sunday', () => {
    const g = buildMonthGrid('2026-07', { firstDay: 0 });
    expect(g[0].date).toBe('2026-06-28');
    expect(g).toHaveLength(35);
  });
  it('handles 4, 5 and 6 row months', () => {
    expect(buildMonthGrid('2026-02', { firstDay: 0 })).toHaveLength(28); // Feb 2026 starts Sunday
    expect(buildMonthGrid('2026-08', { firstDay: 1 })).toHaveLength(42);
    expect(buildMonthGrid('2026-02', { firstDay: 0, fixedWeeks: true })).toHaveLength(42);
  });
  it('every month of 10 years is contiguous and complete', () => {
    for (let y = 2020; y < 2030; y++) {
      for (let m = 1; m <= 12; m++) {
        for (const firstDay of [0, 1, 6]) {
          const month = `${y}-${String(m).padStart(2, '0')}`;
          const g = buildMonthGrid(month, { firstDay });
          expect(g.length % 7).toBe(0);
          expect(weekdayOf(g[0].date)).toBe(firstDay);
          expect(g.filter((d) => !d.outside)).toHaveLength(daysInMonth(y, m));
          for (let i = 1; i < g.length; i++) expect(diffDays(g[i].date, g[i - 1].date)).toBe(1);
          expect(g[6].outside).toBe(false);
          expect(g[g.length - 7].outside).toBe(false);
        }
      }
    }
  });
  it('builds a week', () => {
    expect(buildWeek('2026-07-02', 1).map((d) => d.day)).toEqual([29, 30, 1, 2, 3, 4, 5]);
  });
});

describe('selection', () => {
  it('converts between a selection and a range', () => {
    expect(selectionRange([])).toBeNull();
    expect(selectionRange(['2026-07-10'])).toEqual({ start: '2026-07-10', end: '2026-07-10' });
    expect(selectionRange(['2026-07-10', '2026-07-12'])).toEqual({
      start: '2026-07-10',
      end: '2026-07-12',
    });
    expect(rangeSelection(null)).toEqual([]);
    expect(rangeSelection({ start: '2026-07-10', end: '2026-07-12' })).toEqual([
      '2026-07-10',
      '2026-07-12',
    ]);
  });

  it('single toggles', () => {
    expect(nextSelection('single', [], '2026-07-02')).toEqual(['2026-07-02']);
    expect(nextSelection('single', ['2026-07-02'], '2026-07-02')).toEqual([]);
    expect(nextSelection('single', ['2026-07-02'], '2026-07-03')).toEqual(['2026-07-03']);
  });
  it('multiple adds and removes, sorted', () => {
    const a = nextSelection('multiple', ['2026-07-05'], '2026-07-02');
    expect(a).toEqual(['2026-07-02', '2026-07-05']);
    expect(nextSelection('multiple', a, '2026-07-05')).toEqual(['2026-07-02']);
  });
  it('range picks start then end in either order, then restarts', () => {
    const s1 = nextSelection('range', [], '2026-07-10');
    expect(s1).toEqual(['2026-07-10']);
    expect(nextSelection('range', s1, '2026-07-04')).toEqual(['2026-07-04', '2026-07-10']);
    const s2 = nextSelection('range', s1, '2026-07-12');
    expect(s2).toEqual(['2026-07-10', '2026-07-12']);
    expect(nextSelection('range', s2, '2026-07-20')).toEqual(['2026-07-20']);
  });
  it('reports range states', () => {
    const sel = ['2026-07-10', '2026-07-12'];
    expect(selectionStateOf('range', sel, '2026-07-10')).toBe('rangeStart');
    expect(selectionStateOf('range', sel, '2026-07-11')).toBe('rangeMiddle');
    expect(selectionStateOf('range', sel, '2026-07-12')).toBe('rangeEnd');
    expect(selectionStateOf('range', sel, '2026-07-13')).toBe('none');
    expect(selectionStateOf('range', ['2026-07-10'], '2026-07-10')).toBe('selected');
  });
});

describe('locale', () => {
  it('orders weekday names by first day', () => {
    expect(weekdayNames(1, 'short', 'en-US')).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun',
    ]);
    expect(weekdayNames(0, 'short', 'en-US')[0]).toBe('Sun');
  });
  it('formats months', () => {
    expect(formatMonth('2026-07', 'en-US')).toBe('July 2026');
  });
});

describe('model', () => {
  const base = {
    mode: 'month' as const,
    month: '2026-07',
    date: '2026-07-02',
    firstDay: 1,
    today: '2026-07-02',
    showOutsideDays: true,
    fixedWeeks: false,
    selectionMode: 'single' as const,
    selection: ['2026-07-10'],
  };
  it('resolves and interns styles', () => {
    const m = buildGridModel({
      ...base,
      theme: { variants: { done: { fillColor: 'green' } }, selected: { backgroundColor: 'red' } },
      days: {
        '2026-07-08': { variant: 'done', fill: 0.5 },
        '2026-07-09': { variant: 'done', fill: 1 },
      },
    });
    expect(m.rows).toBe(5);
    const by = (d: string) => m.cells.find((c) => c.date === d)!;
    expect(by('2026-07-08').styleIndex).toBe(by('2026-07-09').styleIndex);
    expect(m.styles[by('2026-07-08').styleIndex].fillColor).toBe('green');
    expect(m.styles[by('2026-07-10').styleIndex].backgroundColor).toBe('red');
    expect(by('2026-07-02').isToday).toBe(true);
    expect(by('2026-06-29').isOutside).toBe(true);
    // Far fewer styles than cells
    expect(m.styles.length).toBeLessThan(8);
  });
  it('disables out-of-range days and hides outside days', () => {
    const m = buildGridModel({ ...base, minDate: '2026-07-05', showOutsideDays: false });
    expect(m.cells.find((c) => c.date === '2026-07-04')!.isDisabled).toBe(true);
    expect(m.cells.find((c) => c.date === '2026-07-05')!.isDisabled).toBe(false);
    expect(m.cells[0].hidden).toBe(true);
  });
});

describe('month list', () => {
  it('counts months between two months', () => {
    expect(diffMonths('2026-07', '2026-07')).toBe(0);
    expect(diffMonths('2027-01', '2026-12')).toBe(1);
    expect(diffMonths('2024-12', '2026-07')).toBe(-19);
    expect(addMonths('2026-07', diffMonths('1999-03', '2026-07'))).toBe('1999-03');
  });
  it('counts rows without building the grid', () => {
    for (const firstDay of [0, 1, 6]) {
      for (let i = -30; i <= 30; i++) {
        const month = addMonths('2026-07', i);
        expect(monthRowCount(month, { firstDay })).toBe(
          buildMonthGrid(month, { firstDay }).length / 7
        );
      }
    }
    expect(monthRowCount('2026-02', { firstDay: 0 })).toBe(4); // Feb 2026 starts on a Sunday
    expect(monthRowCount('2026-02', { firstDay: 0, fixedWeeks: true })).toBe(6);
  });
  it('lays months out back to back', () => {
    const layout = buildMonthListLayout({
      firstMonth: '2026-01',
      count: 12,
      width: 350,
      firstDay: 1,
      fixedWeeks: false,
      cellHeight: 'square',
      gap: 0,
      monthHeaderHeight: 40,
      monthSpacing: 10,
    });
    expect(layout.months[0]).toBe('2026-01');
    expect(layout.months[11]).toBe('2026-12');
    expect(layout.offsets[0]).toBe(0);
    // January 2026, Monday first: 5 rows of 50pt
    expect(layout.lengths[0]).toBe(40 + 5 * 50 + 10);
    for (let i = 1; i < 12; i++) {
      expect(layout.offsets[i]).toBe(layout.offsets[i - 1] + layout.lengths[i - 1]);
    }
  });
  it('uses fixed cell height and gap', () => {
    const layout = buildMonthListLayout({
      firstMonth: '2026-03',
      count: 1,
      width: 350,
      firstDay: 1,
      fixedWeeks: true,
      cellHeight: 44,
      gap: 2,
      monthHeaderHeight: 0,
      monthSpacing: 0,
    });
    expect(layout.lengths[0]).toBe(6 * 44 + 5 * 2);
  });
});

describe('paging', () => {
  it('steps by months or weeks', () => {
    expect(stepAnchor('month', '2026-07-15', 1)).toBe('2026-08-01');
    expect(stepAnchor('month', '2026-01-31', -1)).toBe('2025-12-01');
    expect(stepAnchor('week', '2026-07-02', 1)).toBe('2026-07-09');
    expect(stepAnchor('week', '2026-01-01', -1)).toBe('2025-12-25');
  });
  it('counts pages between two dates', () => {
    expect(pagesBetween('month', '2026-07-31', '2026-08-01', 1)).toBe(1);
    expect(pagesBetween('month', '2026-07-02', '2024-12-20', 1)).toBe(-19);
    // Sunday 2026-07-05 and Monday 2026-07-06: same week only when weeks start on Sunday
    expect(pagesBetween('week', '2026-07-05', '2026-07-06', 1)).toBe(1);
    expect(pagesBetween('week', '2026-07-05', '2026-07-06', 0)).toBe(0);
    expect(pagesBetween('week', '2026-07-02', stepAnchor('week', '2026-07-02', -30), 1)).toBe(-30);
  });
  it('titles a page', () => {
    expect(pageTitle('month', '2026-07-02', 1, 'en-US')).toBe('July 2026');
    expect(pageTitle('week', '2026-07-02', 1, 'en-US')).toBe('Jun 29 – Jul 5');
  });
});

describe('registered locales', () => {
  const tr = {
    monthNames: [
      'Ocak',
      'Şubat',
      'Mart',
      'Nisan',
      'Mayıs',
      'Haziran',
      'Temmuz',
      'Ağustos',
      'Eylül',
      'Ekim',
      'Kasım',
      'Aralık',
    ],
    monthNamesShort: [
      'Oca',
      'Şub',
      'Mar',
      'Nis',
      'May',
      'Haz',
      'Tem',
      'Ağu',
      'Eyl',
      'Eki',
      'Kas',
      'Ara',
    ],
    dayNames: ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
    dayNamesShort: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
    today: 'Bugün',
  };
  afterEach(() => {
    delete LocaleConfig.locales['x-tr'];
    LocaleConfig.defaultLocale = '';
  });
  it('uses registered names instead of Intl', () => {
    registerLocale('x-tr', tr);
    expect(formatMonth('2026-07', 'x-tr')).toBe('Temmuz 2026');
    expect(formatMonth('2026-07', 'x-tr', { month: 'short' })).toBe('Tem');
    expect(weekdayNames(1, 'short', 'x-tr')).toEqual([
      'Pzt',
      'Sal',
      'Çar',
      'Per',
      'Cum',
      'Cmt',
      'Paz',
    ]);
    expect(weekdayNames(1, 'narrow', 'x-tr')[0]).toBe('P');
    expect(formatDate('2026-07-02', 'x-tr')).toBe('Perşembe, 2 Temmuz 2026');
    expect(localeLabel('today', 'x-tr')).toBe('Bugün');
    expect(localeLabel('next', 'x-tr')).toBe('Next');
  });
  it('supports the LocaleConfig shape of react-native-calendars', () => {
    LocaleConfig.locales['x-tr'] = tr;
    LocaleConfig.defaultLocale = 'x-tr';
    expect(formatMonth('2026-12')).toBe('Aralık 2026');
    expect(pageTitle('week', '2026-07-02', 1)).toBe('29 Haz – 5 Tem');
    // An explicit locale still wins over the default.
    expect(formatMonth('2026-12', 'en-US')).toBe('December 2026');
  });
});

describe('disabled rules', () => {
  const base = {
    mode: 'month' as const,
    month: '2026-07',
    date: '2026-07-02',
    firstDay: 1,
    showOutsideDays: true,
    fixedWeeks: false,
    selectionMode: 'none' as const,
    selection: [],
    today: '2026-07-02',
    locale: 'en-US',
  };
  const disabledOf = (model: ReturnType<typeof buildGridModel>, date: string) =>
    model.cells.find((c) => c.date === date)!.isDisabled;
  it('disables weekdays', () => {
    const model = buildGridModel({ ...base, disabledWeekdays: [0, 6] });
    expect(disabledOf(model, '2026-07-04')).toBe(true); // Saturday
    expect(disabledOf(model, '2026-07-05')).toBe(true); // Sunday
    expect(disabledOf(model, '2026-07-06')).toBe(false);
  });
  it('disables by default, except days that opt in', () => {
    const model = buildGridModel({
      ...base,
      disabledByDefault: true,
      maxDate: '2026-07-20',
      days: { '2026-07-10': { disabled: false }, '2026-07-25': { disabled: false } },
    });
    expect(disabledOf(model, '2026-07-09')).toBe(true);
    expect(disabledOf(model, '2026-07-10')).toBe(false);
    expect(disabledOf(model, '2026-07-25')).toBe(true); // past maxDate: the range always wins
  });
});

describe('expandable calendar', () => {
  test('weekRowOf finds the row of a date in its month', () => {
    // July 2026 starts on a Wednesday.
    expect(weekRowOf('2026-07-01', 1)).toBe(0);
    expect(weekRowOf('2026-07-05', 1)).toBe(0);
    expect(weekRowOf('2026-07-06', 1)).toBe(1);
    expect(weekRowOf('2026-07-31', 1)).toBe(4);
    expect(weekRowOf('2026-07-05', 0)).toBe(1);
  });

  test('focusIn prefers a candidate inside the month', () => {
    expect(focusIn('2026-07', ['2026-06-30', '2026-07-14', '2026-07-02'])).toBe('2026-07-14');
    expect(focusIn('2026-08', [undefined, '2026-07-02'])).toBe('2026-08-01');
  });

  test('anchorFor snaps months to their first day', () => {
    expect(anchorFor('month', '2026-07-14')).toBe('2026-07-01');
    expect(anchorFor('month', '2026-07')).toBe('2026-07-01');
    expect(anchorFor('week', '2026-07-14')).toBe('2026-07-14');
  });
});
