import { dateInTimeZone, minutesInTimeZone, todayIn, zonedInstant } from '../core/timezone';

const BERLIN = 'Europe/Berlin';
const NEW_YORK = 'America/New_York';
const HOUR = 3_600_000;

describe('dateInTimeZone', () => {
  it('gives the date on each side of the date line for one instant', () => {
    const instant = Date.UTC(2026, 6, 17, 2, 30);
    expect(dateInTimeZone(instant, 'Asia/Tokyo')).toBe('2026-07-17');
    expect(dateInTimeZone(instant, 'America/Los_Angeles')).toBe('2026-07-16');
    expect(dateInTimeZone(instant, 'UTC')).toBe('2026-07-17');
  });

  it('takes a Date as well as epoch ms', () => {
    expect(dateInTimeZone(new Date(Date.UTC(2026, 0, 1, 0, 0)), NEW_YORK)).toBe('2025-12-31');
  });

  it('changes at local midnight', () => {
    // Midnight in Berlin in summer is 22:00 UTC.
    expect(dateInTimeZone(Date.UTC(2026, 6, 16, 21, 59, 59), BERLIN)).toBe('2026-07-16');
    expect(dateInTimeZone(Date.UTC(2026, 6, 16, 22, 0, 0), BERLIN)).toBe('2026-07-17');
  });

  it('throws for a zone that does not exist', () => {
    expect(() => dateInTimeZone(0, 'Mars/Olympus_Mons')).toThrow(RangeError);
  });
});

describe('minutesInTimeZone', () => {
  it('counts minutes from local midnight', () => {
    const instant = Date.UTC(2026, 6, 17, 2, 30);
    expect(minutesInTimeZone(instant, 'UTC')).toBe(150);
    expect(minutesInTimeZone(instant, 'Asia/Tokyo')).toBe(11 * 60 + 30);
    expect(minutesInTimeZone(instant, 'America/Los_Angeles')).toBe(19 * 60 + 30);
  });

  it('is 0 at midnight, not 24 hours', () => {
    expect(minutesInTimeZone(Date.UTC(2026, 6, 16, 22, 0), BERLIN)).toBe(0);
    expect(minutesInTimeZone(Date.UTC(2026, 6, 16, 21, 59, 59), BERLIN)).toBe(23 * 60 + 59);
  });

  it('follows zones that are not whole hours from UTC', () => {
    expect(minutesInTimeZone(Date.UTC(2026, 6, 17, 0, 0), 'Asia/Kolkata')).toBe(5 * 60 + 30);
    expect(minutesInTimeZone(Date.UTC(2026, 6, 17, 0, 0), 'Asia/Kathmandu')).toBe(5 * 60 + 45);
  });
});

describe('todayIn', () => {
  it('is the date of `now` in the zone', () => {
    const now = new Date(Date.UTC(2026, 11, 31, 23, 30));
    expect(todayIn('Asia/Tokyo', now)).toBe('2027-01-01');
    expect(todayIn(NEW_YORK, now)).toBe('2026-12-31');
  });

  it('defaults to the current time', () => {
    expect(todayIn('UTC')).toBe(new Date().toISOString().slice(0, 10));
  });
});

describe('zonedInstant', () => {
  it('finds the instant of a wall time', () => {
    expect(zonedInstant('2026-07-17', 9 * 60, BERLIN)).toBe(Date.UTC(2026, 6, 17, 7, 0));
    expect(zonedInstant('2026-01-17', 9 * 60, BERLIN)).toBe(Date.UTC(2026, 0, 17, 8, 0));
    expect(zonedInstant('2026-07-17', 9 * 60, NEW_YORK)).toBe(Date.UTC(2026, 6, 17, 13, 0));
    expect(zonedInstant('2026-07-17', 0, 'Asia/Tokyo')).toBe(Date.UTC(2026, 6, 16, 15, 0));
    expect(zonedInstant('2026-07-17', 30, 'UTC')).toBe(Date.UTC(2026, 6, 17, 0, 30));
  });

  it('is undone by dateInTimeZone and minutesInTimeZone', () => {
    const zones = [BERLIN, NEW_YORK, 'Asia/Kolkata', 'Pacific/Auckland', 'America/Los_Angeles'];
    for (const zone of zones) {
      for (const date of ['2026-01-15', '2026-03-29', '2026-07-17', '2026-11-01']) {
        for (const minutes of [0, 5 * 60 + 15, 12 * 60, 23 * 60 + 59]) {
          const instant = zonedInstant(date, minutes, zone);
          expect([zone, dateInTimeZone(instant, zone), minutesInTimeZone(instant, zone)]).toEqual([
            zone,
            date,
            minutes,
          ]);
        }
      }
    }
  });

  // Berlin: clocks go from 02:00 to 03:00 on 2026-03-29 (01:00 UTC).
  // New York: clocks go from 02:00 to 03:00 on 2026-03-08 (07:00 UTC).
  describe('when clocks go forward', () => {
    it('is exact on both sides of the gap', () => {
      expect(zonedInstant('2026-03-29', 119, BERLIN)).toBe(Date.UTC(2026, 2, 29, 0, 59));
      expect(zonedInstant('2026-03-29', 180, BERLIN)).toBe(Date.UTC(2026, 2, 29, 1, 0));
      expect(zonedInstant('2026-03-08', 119, NEW_YORK)).toBe(Date.UTC(2026, 2, 8, 6, 59));
      expect(zonedInstant('2026-03-08', 180, NEW_YORK)).toBe(Date.UTC(2026, 2, 8, 7, 0));
    });

    it('moves a skipped time forward by the length of the gap', () => {
      // 02:30 does not exist; it becomes 03:30 summer time.
      const berlin = zonedInstant('2026-03-29', 150, BERLIN);
      expect(berlin).toBe(Date.UTC(2026, 2, 29, 1, 30));
      expect(minutesInTimeZone(berlin, BERLIN)).toBe(210);

      const newYork = zonedInstant('2026-03-08', 150, NEW_YORK);
      expect(newYork).toBe(Date.UTC(2026, 2, 8, 7, 30));
      expect(minutesInTimeZone(newYork, NEW_YORK)).toBe(210);
    });
  });

  // Berlin: clocks go from 03:00 back to 02:00 on 2026-10-25 (01:00 UTC).
  // New York: clocks go from 02:00 back to 01:00 on 2026-11-01 (06:00 UTC).
  describe('when clocks go back', () => {
    it('picks the first of the two instants of a repeated time', () => {
      // 02:30 happens at 00:30 UTC (summer time) and again at 01:30 UTC.
      expect(zonedInstant('2026-10-25', 150, BERLIN)).toBe(Date.UTC(2026, 9, 25, 0, 30));
      // 01:30 happens at 05:30 UTC (daylight time) and again at 06:30 UTC.
      expect(zonedInstant('2026-11-01', 90, NEW_YORK)).toBe(Date.UTC(2026, 10, 1, 5, 30));
    });

    it('is exact on both sides of the repeated hour', () => {
      expect(zonedInstant('2026-10-25', 119, BERLIN)).toBe(Date.UTC(2026, 9, 24, 23, 59));
      expect(zonedInstant('2026-10-25', 180, BERLIN)).toBe(Date.UTC(2026, 9, 25, 2, 0));
      expect(zonedInstant('2026-11-01', 59, NEW_YORK)).toBe(Date.UTC(2026, 10, 1, 4, 59));
      expect(zonedInstant('2026-11-01', 120, NEW_YORK)).toBe(Date.UTC(2026, 10, 1, 7, 0));
    });

    it('makes that day 25 hours long', () => {
      const midnight = zonedInstant('2026-10-25', 0, BERLIN);
      expect(zonedInstant('2026-10-26', 0, BERLIN) - midnight).toBe(25 * HOUR);
      expect(zonedInstant('2026-03-30', 0, BERLIN) - zonedInstant('2026-03-29', 0, BERLIN)).toBe(
        23 * HOUR
      );
    });
  });

  it('accepts minutes past the end of the day', () => {
    expect(zonedInstant('2026-07-17', 24 * 60 + 30, BERLIN)).toBe(
      zonedInstant('2026-07-18', 30, BERLIN)
    );
  });
});
