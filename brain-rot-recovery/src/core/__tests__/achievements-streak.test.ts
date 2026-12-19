import { computeAchievements } from '../achievements';
import { makeResult } from '@/test-utils/factories';

const at = (id: string, day: string, t: number) => makeResult({ id, localDate: day, playedAt: t });

describe('streak badges', () => {
  it('unlock on the third day of a streak (one rest day allowed)', () => {
    const rs = [at('a', '2026-12-01', 1), at('b', '2026-12-03', 2), at('c', '2026-12-04', 3)];
    const s3 = computeAchievements(rs, []).find((a) => a.id === 'streak-3');
    expect(s3?.unlockedAt).toBe(3);
  });

  it('do not unlock across a two-day gap', () => {
    const rs = [at('a', '2026-12-01', 1), at('b', '2026-12-02', 2), at('c', '2026-12-05', 3)];
    expect(computeAchievements(rs, []).find((a) => a.id === 'streak-3')?.unlockedAt).toBeNull();
  });

  it('handle a day that arrives out of order (timezone change)', () => {
    const rs = [at('a', '2026-12-01', 1), at('b', '2026-12-03', 2), at('c', '2026-12-02', 3), at('d', '2026-12-04', 4)];
    const st = computeAchievements(rs, []).find((a) => a.id === 'streak-3');
    expect(st?.unlockedAt).toBe(3); // the late day completes 1–2–3
    expect(st?.current).toBe(3);
  });
});
