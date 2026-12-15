import { addDays, weekdayOf } from '../core/date';
import { RecurrenceRule, expandRecurrence, formatRRule, parseRRule } from '../core/recurrence';

describe('expandRecurrence', () => {
  describe('daily', () => {
    it('repeats every day inside the window, both ends included', () => {
      expect(
        expandRecurrence('2026-07-01', { frequency: 'daily' }, '2026-07-03', '2026-07-06')
      ).toEqual(['2026-07-03', '2026-07-04', '2026-07-05', '2026-07-06']);
    });

    it('never starts before the start', () => {
      expect(
        expandRecurrence('2026-07-05', { frequency: 'daily' }, '2026-07-01', '2026-07-06')
      ).toEqual(['2026-07-05', '2026-07-06']);
      expect(
        expandRecurrence('2026-07-05', { frequency: 'daily' }, '2026-06-01', '2026-07-04')
      ).toEqual([]);
    });

    it('keeps the phase of an interval when the window starts later', () => {
      const rule: RecurrenceRule = { frequency: 'daily', interval: 3 };
      expect(expandRecurrence('2026-07-01', rule, '2026-07-05', '2026-07-14')).toEqual([
        '2026-07-07',
        '2026-07-10',
        '2026-07-13',
      ]);
    });

    it('crosses months and leap days', () => {
      expect(
        expandRecurrence('2024-02-27', { frequency: 'daily' }, '2024-02-28', '2024-03-01')
      ).toEqual(['2024-02-28', '2024-02-29', '2024-03-01']);
    });

    it('is the same far from the start as stepping there would be', () => {
      const rule: RecurrenceRule = { frequency: 'daily', interval: 7 };
      const dates = expandRecurrence('1990-01-01', rule, '2090-06-01', '2090-06-30');
      expect(dates).toHaveLength(4);
      for (const date of dates) expect(weekdayOf(date)).toBe(weekdayOf('1990-01-01'));
    });
  });

  describe('weekly', () => {
    it('falls on the weekday of the start by default', () => {
      // 2026-07-02 is a Thursday.
      expect(
        expandRecurrence('2026-07-02', { frequency: 'weekly' }, '2026-07-01', '2026-07-31')
      ).toEqual(['2026-07-02', '2026-07-09', '2026-07-16', '2026-07-23', '2026-07-30']);
    });

    it('falls on each of the weekdays, in date order', () => {
      const rule: RecurrenceRule = { frequency: 'weekly', weekdays: [4, 1] };
      expect(expandRecurrence('2026-07-06', rule, '2026-07-01', '2026-07-19')).toEqual([
        '2026-07-06',
        '2026-07-09',
        '2026-07-13',
        '2026-07-16',
      ]);
    });

    it('leaves out the days of the first week before the start', () => {
      // Starts on Wednesday the 8th: that week's Monday is over.
      const rule: RecurrenceRule = { frequency: 'weekly', weekdays: [1, 3, 5] };
      expect(expandRecurrence('2026-07-08', rule, '2026-07-01', '2026-07-15')).toEqual([
        '2026-07-08',
        '2026-07-10',
        '2026-07-13',
        '2026-07-15',
      ]);
    });

    it('begins on the first of its weekdays when the start is not one', () => {
      // A Wednesday start for a Monday rule.
      const rule: RecurrenceRule = { frequency: 'weekly', weekdays: [1] };
      expect(expandRecurrence('2026-07-08', rule, '2026-07-01', '2026-07-21')).toEqual([
        '2026-07-13',
        '2026-07-20',
      ]);
    });

    it('counts every second week from the week of the start', () => {
      const rule: RecurrenceRule = { frequency: 'weekly', interval: 2, weekdays: [1, 4] };
      // Starts on Thursday the 9th; its week (from Monday the 6th) is week one.
      expect(expandRecurrence('2026-07-09', rule, '2026-07-01', '2026-08-09')).toEqual([
        '2026-07-09',
        '2026-07-20',
        '2026-07-23',
        '2026-08-03',
        '2026-08-06',
      ]);
    });

    it('lets the first day of the week decide which days share a week', () => {
      // Sunday the 12th and Monday the 13th: one week when weeks start on Sunday,
      // two different ones when they start on Monday.
      const rule: RecurrenceRule = { frequency: 'weekly', interval: 2, weekdays: [0, 1] };
      expect(
        expandRecurrence('2026-07-12', rule, '2026-07-12', '2026-07-31', { firstDay: 0 })
      ).toEqual(['2026-07-12', '2026-07-13', '2026-07-26', '2026-07-27']);
      expect(
        expandRecurrence('2026-07-12', rule, '2026-07-12', '2026-07-31', { firstDay: 1 })
      ).toEqual(['2026-07-12', '2026-07-20', '2026-07-26']);
    });

    it('ignores weekdays given twice', () => {
      const rule: RecurrenceRule = { frequency: 'weekly', weekdays: [1, 1] };
      expect(expandRecurrence('2026-07-06', rule, '2026-07-06', '2026-07-13')).toEqual([
        '2026-07-06',
        '2026-07-13',
      ]);
    });

    it('keeps the phase when the window is decades after the start', () => {
      const rule: RecurrenceRule = { frequency: 'weekly', interval: 2, weekdays: [1, 4] };
      const dates = expandRecurrence('2000-01-03', rule, '2060-03-01', '2060-03-31');
      const walked: string[] = [];
      for (let monday = '2000-01-03'; monday <= '2060-03-31'; monday = addDays(monday, 14)) {
        for (const date of [monday, addDays(monday, 3)]) {
          if (date >= '2060-03-01' && date <= '2060-03-31') walked.push(date);
        }
      }
      expect(dates).toEqual(walked);
      expect(dates.length).toBeGreaterThan(3);
    });
  });

  describe('monthly', () => {
    it('falls on the day of the start', () => {
      expect(
        expandRecurrence('2026-01-15', { frequency: 'monthly' }, '2026-01-01', '2026-04-30')
      ).toEqual(['2026-01-15', '2026-02-15', '2026-03-15', '2026-04-15']);
    });

    it('skips the months without a 31st', () => {
      expect(
        expandRecurrence('2026-01-31', { frequency: 'monthly' }, '2026-01-01', '2026-08-31')
      ).toEqual(['2026-01-31', '2026-03-31', '2026-05-31', '2026-07-31', '2026-08-31']);
    });

    it('has a 29th in February only in leap years', () => {
      const rule: RecurrenceRule = { frequency: 'monthly' };
      expect(expandRecurrence('2023-12-29', rule, '2024-02-01', '2024-02-29')).toEqual([
        '2024-02-29',
      ]);
      expect(expandRecurrence('2023-12-29', rule, '2025-02-01', '2025-02-28')).toEqual([]);
    });

    it('crosses years with an interval', () => {
      const rule: RecurrenceRule = { frequency: 'monthly', interval: 5 };
      expect(expandRecurrence('2026-10-10', rule, '2026-01-01', '2027-12-31')).toEqual([
        '2026-10-10',
        '2027-03-10',
        '2027-08-10',
      ]);
    });

    it('does not let a skipped month use up the count', () => {
      const rule: RecurrenceRule = { frequency: 'monthly', count: 3 };
      expect(expandRecurrence('2026-01-31', rule, '2026-01-01', '2026-12-31')).toEqual([
        '2026-01-31',
        '2026-03-31',
        '2026-05-31',
      ]);
      // The same count, seen through a window that starts after the first occurrence.
      expect(expandRecurrence('2026-01-31', rule, '2026-03-01', '2026-12-31')).toEqual([
        '2026-03-31',
        '2026-05-31',
      ]);
    });
  });

  describe('yearly', () => {
    it('falls on the same date each year', () => {
      expect(
        expandRecurrence('2020-07-04', { frequency: 'yearly' }, '2021-01-01', '2023-12-31')
      ).toEqual(['2021-07-04', '2022-07-04', '2023-07-04']);
    });

    it('skips the years without a February 29', () => {
      expect(
        expandRecurrence('2024-02-29', { frequency: 'yearly' }, '2024-01-01', '2033-01-01')
      ).toEqual(['2024-02-29', '2028-02-29', '2032-02-29']);
      // 2100 is not a leap year.
      expect(
        expandRecurrence('2024-02-29', { frequency: 'yearly' }, '2095-01-01', '2105-01-01')
      ).toEqual(['2096-02-29', '2104-02-29']);
    });

    it('can find no leap year at all with an interval', () => {
      const rule: RecurrenceRule = { frequency: 'yearly', interval: 2 };
      expect(expandRecurrence('2024-02-29', rule, '2025-01-01', '2031-12-31')).toEqual([
        '2028-02-29',
      ]);
      expect(expandRecurrence('2024-02-29', rule, '2025-01-01', '2027-12-31')).toEqual([]);
    });
  });

  describe('count, until and except', () => {
    it('stops after count occurrences', () => {
      const rule: RecurrenceRule = { frequency: 'daily', count: 3 };
      expect(expandRecurrence('2026-07-01', rule, '2026-06-01', '2026-12-31')).toEqual([
        '2026-07-01',
        '2026-07-02',
        '2026-07-03',
      ]);
    });

    it('counts from the start, not from the window', () => {
      const rule: RecurrenceRule = { frequency: 'daily', count: 5 };
      expect(expandRecurrence('2026-07-01', rule, '2026-07-04', '2026-12-31')).toEqual([
        '2026-07-04',
        '2026-07-05',
      ]);
      expect(expandRecurrence('2026-07-01', rule, '2026-07-06', '2026-12-31')).toEqual([]);
    });

    it('counts weekly occurrences across a first week that is cut short', () => {
      // Starts on Thursday: week one holds 1 occurrence, later weeks 2.
      const rule: RecurrenceRule = { frequency: 'weekly', weekdays: [1, 4], count: 4 };
      const all = ['2026-07-09', '2026-07-13', '2026-07-16', '2026-07-20'];
      expect(expandRecurrence('2026-07-09', rule, '2026-07-01', '2026-12-31')).toEqual(all);
      expect(expandRecurrence('2026-07-09', rule, '2026-07-14', '2026-12-31')).toEqual(
        all.slice(2)
      );
      expect(expandRecurrence('2026-07-09', rule, '2026-07-21', '2026-12-31')).toEqual([]);
    });

    it('gives nothing for a count of 0', () => {
      const rule: RecurrenceRule = { frequency: 'daily', count: 0 };
      expect(expandRecurrence('2026-07-01', rule, '2026-07-01', '2026-07-31')).toEqual([]);
    });

    it('stops on the until date, inclusive', () => {
      const rule: RecurrenceRule = { frequency: 'daily', until: '2026-07-03' };
      expect(expandRecurrence('2026-07-01', rule, '2026-07-01', '2026-07-31')).toEqual([
        '2026-07-01',
        '2026-07-02',
        '2026-07-03',
      ]);
      expect(expandRecurrence('2026-07-01', rule, '2026-07-04', '2026-07-31')).toEqual([]);
    });

    it('stops at whichever of count and until comes first', () => {
      const start = '2026-07-01';
      expect(
        expandRecurrence(
          start,
          { frequency: 'daily', count: 2, until: '2026-07-10' },
          start,
          '2026-07-31'
        )
      ).toEqual(['2026-07-01', '2026-07-02']);
      expect(
        expandRecurrence(
          start,
          { frequency: 'daily', count: 20, until: '2026-07-02' },
          start,
          '2026-07-31'
        )
      ).toEqual(['2026-07-01', '2026-07-02']);
    });

    it('skips the except dates, which still use up the count', () => {
      const rule: RecurrenceRule = { frequency: 'daily', count: 4, except: ['2026-07-02'] };
      expect(expandRecurrence('2026-07-01', rule, '2026-07-01', '2026-07-31')).toEqual([
        '2026-07-01',
        '2026-07-03',
        '2026-07-04',
      ]);
    });
  });

  describe('bounds', () => {
    it('gives nothing for a window that ends before it starts', () => {
      expect(
        expandRecurrence('2026-07-01', { frequency: 'daily' }, '2026-07-10', '2026-07-05')
      ).toEqual([]);
    });

    it('answers at once for a rule that began centuries before the window', () => {
      const began = Date.now();
      const dates = expandRecurrence(
        '0100-01-01',
        { frequency: 'daily' },
        '9000-01-01',
        '9000-01-31'
      );
      expect(dates).toHaveLength(31);
      expect(dates[0]).toBe('9000-01-01');
      expect(Date.now() - began).toBeLessThan(200);
    });

    it('refuses an interval that is not a whole number from 1', () => {
      for (const interval of [0, -1, 1.5, NaN]) {
        expect(() =>
          expandRecurrence(
            '2026-07-01',
            { frequency: 'daily', interval },
            '2026-07-01',
            '2026-07-02'
          )
        ).toThrow(/interval/);
      }
    });

    it('refuses a weekday outside 0 to 6', () => {
      expect(() =>
        expandRecurrence(
          '2026-07-01',
          { frequency: 'weekly', weekdays: [7] },
          '2026-07-01',
          '2026-07-02'
        )
      ).toThrow(/weekday/);
    });
  });
});

describe('parseRRule', () => {
  it('reads every supported part', () => {
    expect(parseRRule('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH;COUNT=10;UNTIL=20261231')).toEqual({
      frequency: 'weekly',
      interval: 2,
      weekdays: [1, 4],
      count: 10,
      until: '2026-12-31',
    });
  });

  it('reads a bare frequency', () => {
    expect(parseRRule('FREQ=DAILY')).toEqual({ frequency: 'daily' });
    expect(parseRRule('FREQ=MONTHLY')).toEqual({ frequency: 'monthly' });
    expect(parseRRule('FREQ=YEARLY')).toEqual({ frequency: 'yearly' });
  });

  it('accepts the RRULE: prefix, lower case, spaces around and a trailing semicolon', () => {
    expect(parseRRule('  RRULE:freq=weekly;byday=su,sa;  ')).toEqual({
      frequency: 'weekly',
      weekdays: [0, 6],
    });
  });

  it('does not care about the order of the parts', () => {
    expect(parseRRule('COUNT=3;FREQ=DAILY')).toEqual({ frequency: 'daily', count: 3 });
  });

  it.each([
    ['INTERVAL=2', /FREQ/],
    ['', /FREQ/],
    ['FREQ=HOURLY', /frequency "HOURLY"/],
    ['FREQ=MONTHLY;BYMONTHDAY=15', /BYMONTHDAY/],
    ['FREQ=WEEKLY;WKST=SU', /WKST/],
    ['FREQ=WEEKLY;BYDAY=1MO', /weekday "1MO"/],
    ['FREQ=MONTHLY;BYDAY=MO', /BYDAY/],
    ['FREQ=DAILY;UNTIL=20261231T000000Z', /UNTIL/],
    ['FREQ=DAILY;INTERVAL=0', /INTERVAL/],
    ['FREQ=DAILY;INTERVAL=two', /INTERVAL/],
    ['FREQ=DAILY;COUNT=-1', /COUNT/],
  ])('throws on %p', (text, message) => {
    expect(() => parseRRule(text)).toThrow(message);
  });
});

describe('formatRRule', () => {
  it('writes every supported part', () => {
    expect(
      formatRRule({
        frequency: 'weekly',
        interval: 2,
        weekdays: [1, 4],
        count: 10,
        until: '2026-12-31',
      })
    ).toBe('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH;COUNT=10;UNTIL=20261231');
  });

  it('leaves out what is not set, an interval of 1 and the except dates', () => {
    expect(formatRRule({ frequency: 'daily', interval: 1, except: ['2026-07-02'] })).toBe(
      'FREQ=DAILY'
    );
  });

  it('leaves the weekdays out of a rule that is not weekly', () => {
    expect(formatRRule({ frequency: 'monthly', weekdays: [1] })).toBe('FREQ=MONTHLY');
  });

  it('refuses a weekday outside 0 to 6', () => {
    expect(() => formatRRule({ frequency: 'weekly', weekdays: [9] })).toThrow(/weekday/);
  });

  it('writes what parseRRule reads back to the same rule', () => {
    const rules: RecurrenceRule[] = [
      { frequency: 'daily' },
      { frequency: 'weekly', interval: 3, weekdays: [0, 2, 6] },
      { frequency: 'monthly', count: 12 },
      { frequency: 'yearly', until: '2030-02-28' },
    ];
    for (const rule of rules) expect(parseRRule(formatRRule(rule))).toEqual(rule);
  });

  it('gives the same dates after a round trip', () => {
    const rule: RecurrenceRule = { frequency: 'weekly', interval: 2, weekdays: [1, 4], count: 6 };
    const window = ['2026-07-01', '2026-12-31'] as const;
    expect(expandRecurrence('2026-07-06', parseRRule(formatRRule(rule)), ...window)).toEqual(
      expandRecurrence('2026-07-06', rule, ...window)
    );
  });
});
