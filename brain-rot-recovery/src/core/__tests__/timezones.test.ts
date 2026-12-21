import { addDays, diffDays, startOfWeek, toLocalDate } from '../dates';
import { computeStreak } from '../streak';

/**
 * Edge cases: midnight, daylight-saving changes and time zones. Day keys are local calendar
 * dates, so a day is a day even when it lasts 23 or 25 hours.
 *
 * Jest cannot switch time zones inside a run, so `npm run test:timezones` runs this file under
 * several zones (TZ=…) that have different offsets and DST rules.
 */
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

describe(`dates and streaks in ${zone}`, () => {
  it('the day changes exactly at local midnight', () => {
    const lastSecond = new Date(2026, 5, 10, 23, 59, 59).getTime();
    expect(toLocalDate(lastSecond)).toBe('2026-06-10');
    expect(toLocalDate(lastSecond + 1000)).toBe('2026-06-11');
  });

  it('every hour of the year maps to the right calendar day, through every clock change', () => {
    let at = new Date(2026, 0, 1, 0, 30).getTime();
    const end = new Date(2027, 0, 1, 0, 30).getTime();
    let days = 0;
    let last = toLocalDate(at);
    for (; at <= end; at += 3_600_000) {
      const d = toLocalDate(at);
      if (d !== last) {
        expect(diffDays(last, d)).toBe(1);
        days++;
        last = d;
      }
    }
    expect(days).toBe(365);
  });

  it('day arithmetic is exact for a whole year', () => {
    let day = '2026-01-01';
    for (let i = 0; i < 365; i++) {
      const next = addDays(day, 1);
      expect(diffDays(day, next)).toBe(1);
      day = next;
    }
    expect(day).toBe('2027-01-01');
  });

  it('weeks start on Monday on both sides of a clock change', () => {
    // 2026-03-08 (US) and 2026-03-29 (EU) are spring-forward Sundays; 2026-04-05 ends DST in Sydney and Auckland.
    expect(startOfWeek('2026-03-08')).toBe('2026-03-02');
    expect(startOfWeek('2026-03-29')).toBe('2026-03-23');
    expect(startOfWeek('2026-04-05')).toBe('2026-03-30');
  });

  it('a streak through a clock change counts calendar days, with one rest day allowed', () => {
    const days = ['2026-03-06', '2026-03-07', '2026-03-08', '2026-03-09', '2026-03-28', '2026-03-29', '2026-03-31'];
    expect(computeStreak(days, '2026-03-31')).toMatchObject({ current: 3, longest: 4 });
    // Two missed days end the streak quietly.
    expect(computeStreak(days, '2026-04-03').current).toBe(0);
  });
});
