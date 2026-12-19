import { addDays } from '../dates';
import { ALL_GAMES } from '../catalog';
import { derive } from '../progress';
import { makeResult } from '@/test-utils/factories';

/** Two years of heavy daily use (≈ 8 games a day) must still derive quickly on a phone-class CPU. */
it('derives progress from 6,000 results in well under a second', () => {
  const results = [];
  let day = '2025-01-01';
  for (let i = 0; i < 6000; i++) {
    if (i % 8 === 0) day = addDays(day, 1);
    const g = ALL_GAMES[i % ALL_GAMES.length];
    results.push(makeResult({ id: `p${i}`, gameId: g.id, localDate: day, performance: 0.5 + (i % 5) / 10, accuracy: 0.6 }));
  }
  const t0 = performance.now();
  const d = derive({ results, focusSessions: [], baselineLevels: {}, ageStartLevel: 2, today: day });
  const ms = performance.now() - t0;
  expect(d.totalGames).toBe(6000);
  expect(d.achievements.find((a) => a.id === 'games-100')?.unlockedAt).not.toBeNull();
  // Node here is several times faster than a mid-range phone; keep a wide margin.
  expect(ms).toBeLessThan(400);
  console.log(`derive(6000 results): ${ms.toFixed(1)} ms`);
});
