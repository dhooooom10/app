import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import type { SqlDriver } from '@/data/driver';
import { openNodeDriver } from '@/test-utils/nodeDriver';

import { getRepo, initApp, recordResult, resetStoreForTests, retryPendingWrites, updateSettings, useApp, wipeAllData } from '../store';

/**
 * Edge case: the phone's storage is full, so writes to the database fail. The app must not
 * crash or lose the session: it keeps the data in memory, says so calmly, retries later, and
 * never writes back stale or deleted data.
 */
const NOW = new Date(2026, 11, 21, 10, 0, 0).getTime();
const outcome = { correct: 8, total: 10, durationMs: 60_000, reactionTimesMs: Array(10).fill(800) };

let file: string;
let full = false;

function failingDriver(): SqlDriver {
  const base = openNodeDriver(file);
  return {
    ...base,
    run: (sql, params) => {
      if (full && /^\s*(INSERT|UPDATE|DELETE|REPLACE)/i.test(sql)) throw new Error('database or disk is full');
      base.run(sql, params);
    },
  };
}

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mr-full-')), 'db.sqlite');
  full = false;
  resetStoreForTests();
  initApp(failingDriver(), { language: 'en' });
});

afterEach(() => jest.restoreAllMocks());

describe('writes fail when storage is full', () => {
  it('keeps the result in memory, flags it, and saves it on retry once space is free', () => {
    full = true;
    const summary = recordResult({ gameId: 'reaction', context: 'free', level: 1, outcome, now: NOW });
    expect(summary.record.accuracy).toBeCloseTo(0.8);
    expect(useApp.getState().results).toHaveLength(1);
    expect(useApp.getState().saveFailed).toBe(true);
    expect(getRepo().listResults()).toHaveLength(0);

    // Still full: the retry fails quietly and the notice stays.
    expect(retryPendingWrites()).toBe(false);
    expect(useApp.getState().saveFailed).toBe(true);

    full = false;
    expect(retryPendingWrites()).toBe(true);
    expect(useApp.getState().saveFailed).toBe(false);
    expect(getRepo().listResults()).toHaveLength(1);

    // After a restart the result is there.
    resetStoreForTests();
    initApp(openNodeDriver(file), { language: 'en' });
    expect(useApp.getState().results.map((r) => r.id)).toEqual([summary.record.id]);
  });

  it('a newer write to the same key wins; a retry never restores an older value', () => {
    full = true;
    updateSettings({ sound: false });
    full = false;
    updateSettings({ sound: true, haptics: false });
    // The newer write succeeded, so nothing is left waiting and the notice clears.
    expect(useApp.getState().saveFailed).toBe(false);
    expect(retryPendingWrites()).toBe(true);
    resetStoreForTests();
    initApp(openNodeDriver(file), { language: 'en' });
    expect(useApp.getState().settings).toMatchObject({ sound: true, haptics: false });
  });

  it('delete all data: reports failure without changing anything, and deleted data never comes back', () => {
    recordResult({ gameId: 'reaction', context: 'free', level: 1, outcome, now: NOW });
    full = true;
    expect(wipeAllData()).toBe(false);
    expect(useApp.getState().results).toHaveLength(1);

    // A result that failed to save, then a successful wipe: the retry must not bring it back.
    recordResult({ gameId: 'reaction', context: 'free', level: 1, outcome, now: NOW + 1 });
    full = false;
    expect(wipeAllData()).toBe(true);
    expect(retryPendingWrites()).toBe(true);
    expect(getRepo().listResults()).toHaveLength(0);
    expect(useApp.getState().saveFailed).toBe(false);
  });
});
