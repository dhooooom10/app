import { bucketLabel } from '../labels';

describe('bucketLabel', () => {
  it('uses the day of the month alone for Arabic day buckets, so it fits seven columns', () => {
    expect(bucketLabel('2026-12-15', 'day', 'ar')).toBe('15');
    expect(bucketLabel('2026-12-01', 'day', 'ar')).toBe('1');
  });

  it('uses a short weekday for English day buckets', () => {
    expect(bucketLabel('2026-12-21', 'day', 'en')).toBe('Mon');
  });

  it('keeps day/month for week buckets and Western digits throughout', () => {
    expect(bucketLabel('2026-12-14', 'week', 'ar')).toBe('14/12');
    expect(bucketLabel('2026-12-14', 'week', 'en')).toBe('14/12');
    expect(bucketLabel('2026-12-01', 'month', 'ar')).not.toMatch(/[\u0660-\u0669]/);
  });
});
