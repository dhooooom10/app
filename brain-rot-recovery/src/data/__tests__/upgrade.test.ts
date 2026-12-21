import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { initApp, resetStoreForTests, useApp } from '@/state/store';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from '@/state/models';
import { openNodeDriver } from '@/test-utils/nodeDriver';

import { MIGRATIONS, Repository, SCHEMA_VERSION } from '../repository';

/**
 * Upgrades keep people's data. Version 1.0 ships schema 1; from then on a shipped migration
 * must never be edited (phones that already ran it would never see the change), only new
 * migrations appended. Stored documents written by an older version load with today's
 * defaults filled in.
 */
describe('upgrade safety', () => {
  it('the migration shipped in 1.0 is frozen: append a new migration instead of editing it', () => {
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(1);
    const hash = createHash('sha256').update(MIGRATIONS[0]).digest('hex');
    expect(hash).toBe('9416ddc6eb9a214532c8405bf85b518f3290cf51809d5d600f982f26c6dcff97');
  });

  it('a database left by an older build keeps its rows when the app starts again', () => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mr-upgrade-')), 'db.sqlite');
    const old = openNodeDriver(file);
    const repo = new Repository(old);
    repo.migrate();
    old.run(
      `INSERT INTO results (id, game_id, skill, context, level, correct, total, accuracy, performance, score, xp, duration_ms, played_at, local_date)
       VALUES ('r1', 'reaction', 'speed', 'free', 2, 8, 10, 0.8, 0.7, 140, 20, 60000, 1766300000000, '2025-12-21')`,
    );
    // Settings and profile as an older version wrote them: fewer fields than today.
    repo.setKv('settings', { language: 'ar', sound: false }, 1);
    repo.setKv('profile', { onboarded: true, ageGroup: 'child' }, 1);
    old.close();

    resetStoreForTests();
    initApp(openNodeDriver(file), { language: 'en' });
    const s = useApp.getState();
    expect(s.status).toBe('ready');
    expect(s.results.map((r) => r.id)).toEqual(['r1']);
    // Stored values win; anything newer comes from today's defaults.
    expect(s.settings).toEqual({ ...DEFAULT_SETTINGS, language: 'ar', sound: false });
    // A profile from a build that still offered the Kids group keeps working unchanged.
    expect(s.profile).toEqual({ ...DEFAULT_PROFILE, onboarded: true, ageGroup: 'child' });
  });
});
