import { bucketLabel } from '../labels';

describe('bucketLabel', () => {
  it('uses a short weekday for Arabic day buckets too, without the article, so both languages read alike', () => {
    expect(bucketLabel('2026-12-15', 'day', 'ar')).toBe('ثلاثاء');
    expect(bucketLabel('2026-12-20', 'day', 'ar')).toBe('أحد');
    expect(bucketLabel('2026-12-19', 'day', 'ar')).toBe('سبت');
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
