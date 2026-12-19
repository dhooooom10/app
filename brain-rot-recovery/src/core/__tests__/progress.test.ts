import { computeAchievements } from '../achievements';
import { comparePeriods, mostImproved, overallScore, series, skillScores, weakPoints } from '../analytics';
import { dailyChallenge, evaluateDaily, evaluateWeekly, weeklyChallenges } from '../challenges';
import { addDays, diffDays, startOfWeek } from '../dates';
import { levelFromXp, xpForLevel } from '../levels';
import { derive } from '../progress';
import { computeStreak } from '../streak';
import { makeResult } from '@/test-utils/factories';

describe('dates', () => {
  it('adds days across months and computes week starts (Monday)', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(diffDays('2026-12-01', '2026-12-19')).toBe(18);
    expect(startOfWeek('2026-12-19')).toBe('2026-12-14'); // Saturday → Monday
  });
});

describe('streak (gentle)', () => {
  it('counts consecutive days and forgives one rest day', () => {
    expect(computeStreak(['2026-12-17', '2026-12-18', '2026-12-19'], '2026-12-19').current).toBe(3);
    expect(computeStreak(['2026-12-15', '2026-12-17', '2026-12-19'], '2026-12-19').current).toBe(3);
  });
  it('breaks after two missed days but keeps the longest', () => {
    const s = computeStreak(['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-16'], '2026-12-19');
    expect(s.current).toBe(0);
    expect(s.longest).toBe(3);
  });
  it('is "at risk" (not lost) when today is not trained yet', () => {
    const s = computeStreak(['2026-12-18'], '2026-12-19');
    expect(s).toEqual({ current: 1, longest: 1, atRisk: true });
  });
});

describe('levels', () => {
  it('maps xp to player levels', () => {
    expect(xpForLevel(2)).toBe(100);
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(99).level).toBe(1);
    expect(levelFromXp(100).level).toBe(2);
    expect(levelFromXp(450)).toMatchObject({ level: 3, intoLevel: 150, levelSpan: 300 });
  });
});

describe('analytics are honest about missing data', () => {
  it('returns null scores without data', () => {
    const s = skillScores([]);
    expect(s.memory.score).toBeNull();
    expect(overallScore(s)).toBeNull();
  });
  it('scores skills from the last results and keeps the assessment baseline', () => {
    const rs = [
      makeResult({ gameId: 'number-memory', context: 'assessment', level: 3, performance: 0.5, localDate: '2026-12-01' }),
      makeResult({ gameId: 'memory-cards', level: 4, performance: 0.5, localDate: '2026-12-02' }),
    ];
    const s = skillScores(rs);
    expect(s.memory.baseline).toBe(250);
    expect(s.memory.score).toBe(300); // mean(250, 350)
    expect(s.focus.score).toBeNull();
    expect(overallScore(s)).toBe(300);
  });
  it('builds daily/weekly series with empty buckets', () => {
    const rs = [makeResult({ localDate: '2026-12-19', durationMs: 120_000 })];
    const days = series(rs, 'day', 7, '2026-12-19');
    expect(days).toHaveLength(7);
    expect(days[6]).toMatchObject({ start: '2026-12-19', sessions: 1, minutes: 2 });
    expect(days[0].avgIndex).toBeNull();
    expect(series(rs, 'month', 3, '2026-12-19').map((b) => b.start)).toEqual(['2026-10-01', '2026-11-01', '2026-12-01']);
  });
  it('compares periods and finds most improved games', () => {
    const rs = [
      makeResult({ localDate: '2026-12-08', level: 2, performance: 0.5 }),
      makeResult({ localDate: '2026-12-15', level: 3, performance: 0.5 }),
      makeResult({ localDate: '2026-12-16', level: 4, performance: 0.5 }),
      makeResult({ localDate: '2026-12-17', level: 5, performance: 0.5 }),
    ];
    const c = comparePeriods(rs, 'week', '2026-12-19');
    expect(c.delta).toBe(350 - 150);
    const imp = mostImproved(rs);
    expect(imp[0]).toMatchObject({ gameId: 'color-focus', from: 200, to: 400 });
  });
  it('lists untrained skills as weak points', () => {
    const rs = [makeResult({ gameId: 'reaction', localDate: '2026-12-19' })];
    const wp = weakPoints(skillScores(rs), '2026-12-19');
    expect(wp.map((w) => w.skill)).toEqual(expect.arrayContaining(['focus', 'memory', 'logic', 'deep']));
  });
});

describe('challenges', () => {
  it('are stable per day / week', () => {
    expect(dailyChallenge('2026-12-19')).toEqual(dailyChallenge('2026-12-19'));
    expect(weeklyChallenges('2026-12-15')).toEqual(weeklyChallenges('2026-12-19'));
    expect(weeklyChallenges('2026-12-19')).toHaveLength(2);
  });
  it('are evaluated from real results only', () => {
    const day = '2026-12-19';
    expect(evaluateDaily(day, []).done).toBe(false);
    const everything = [
      makeResult({ gameId: 'color-focus', localDate: day, accuracy: 1 }),
      makeResult({ gameId: 'number-memory', localDate: day, accuracy: 1 }),
      makeResult({ gameId: 'number-sequence', localDate: day, accuracy: 1 }),
      makeResult({ gameId: 'reaction', localDate: day, accuracy: 1 }),
      makeResult({ gameId: 'sustained-attention', localDate: day, accuracy: 1, planDate: day, planSlot: 0, planSize: 1 }),
    ];
    expect(evaluateDaily(day, everything).done).toBe(true);
    const weekly = evaluateWeekly(day, everything, []);
    expect(weekly.every((c) => c.current <= c.target)).toBe(true);
  });
});

describe('achievements', () => {
  it('unlock at the moment the condition is first met', () => {
    const rs = [
      makeResult({ localDate: '2026-12-17', playedAt: 1000, accuracy: 0.5 }),
      makeResult({ localDate: '2026-12-18', playedAt: 2000, accuracy: 0.95, total: 10 }),
      makeResult({ localDate: '2026-12-19', playedAt: 3000, gameId: 'focus-timer', accuracy: 0.8 }),
    ];
    const a = Object.fromEntries(computeAchievements(rs, []).map((x) => [x.id, x]));
    expect(a['first-session'].unlockedAt).toBe(1000);
    expect(a['accuracy-90'].unlockedAt).toBe(2000);
    expect(a['streak-3'].unlockedAt).toBe(3000);
    expect(a['deep-focus'].unlockedAt).toBe(3000);
    expect(a['games-10']).toMatchObject({ unlockedAt: null, current: 3, target: 10 });
  });
  it('detects improvement over the baseline', () => {
    const rs = [
      makeResult({ gameId: 'reaction', context: 'assessment', level: 2, performance: 0.5, playedAt: 1 }),
      ...[0, 1, 2].map((i) => makeResult({ gameId: 'reaction', level: 4, performance: 0.6, playedAt: 10_000 + i })),
    ];
    const a = computeAchievements(rs, []).find((x) => x.id === 'improved-baseline');
    expect(a?.unlockedAt).not.toBeNull();
  });
  it('counts focus-session minutes', () => {
    const a = computeAchievements([], [
      { id: 'f', startedAt: 0, plannedMs: 3_600_000, actualMs: 3_600_000, completed: true, localDate: '2026-12-19' },
    ]).find((x) => x.id === 'focus-hour');
    expect(a?.unlockedAt).toBe(3_600_000);
  });
});

describe('derive()', () => {
  it('adds plan and challenge bonuses on top of result xp', () => {
    const day = '2026-12-19';
    const rs = [0, 1, 2, 3].map((slot) =>
      makeResult({ localDate: day, xp: 20, planDate: day, planSlot: slot, planSize: 4, gameId: (['color-focus', 'number-memory', 'number-sequence', 'focus-timer'] as const)[slot] }),
    );
    const d = derive({ results: rs, focusSessions: [], baselineLevels: {}, ageStartLevel: 2, today: day });
    expect(d.xp.base).toBe(80);
    expect(d.xp.bonus).toBeGreaterThanOrEqual(30);
    expect(d.planDays.has(day)).toBe(true);
    expect(d.totalGames).toBe(4);
    expect(d.streak.current).toBe(1);
  });
});
