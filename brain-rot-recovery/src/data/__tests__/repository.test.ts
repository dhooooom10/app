import { Repository, SCHEMA_VERSION } from '../repository';
import { openNodeDriver } from '@/test-utils/nodeDriver';
import { makeResult } from '@/test-utils/factories';

describe('Repository (real SQLite)', () => {
  const setup = () => {
    const db = openNodeDriver();
    const repo = new Repository(db);
    repo.migrate();
    return { db, repo };
  };

  it('migrates once and is idempotent', () => {
    const { db, repo } = setup();
    repo.migrate();
    expect(db.all<{ user_version: number }>('PRAGMA user_version')[0].user_version).toBe(SCHEMA_VERSION);
  });

  it('round-trips results in chronological order', () => {
    const { repo } = setup();
    const a = makeResult({ id: 'a', playedAt: 2000, meanRtMs: 412, attempts: 9 });
    const b = makeResult({ id: 'b', playedAt: 1000, planDate: '2026-12-01', planSlot: 2, planSize: 4 });
    expect(repo.insertResult(a)).toBe(true);
    expect(repo.insertResult(b)).toBe(true);
    expect(repo.insertResult(a)).toBe(false); // idempotent (sync merges)
    expect(repo.listResults()).toEqual([b, a]);
  });

  it('tracks unsynced rows', () => {
    const { repo } = setup();
    repo.insertResult(makeResult({ id: 'x' }));
    repo.insertResult(makeResult({ id: 'y' }), true);
    expect(repo.unsyncedResults().map((r) => r.id)).toEqual(['x']);
    repo.markResultsSynced(['x']);
    expect(repo.unsyncedResults()).toEqual([]);
  });

  it('stores key/value documents and focus sessions, and wipes everything', () => {
    const { repo } = setup();
    repo.setKv('settings', { language: 'ar' }, 5);
    repo.setKv('settings', { language: 'en' }, 6);
    repo.setKv('plan:2026-12-19', { date: '2026-12-19', slots: [] });
    expect(repo.getKv('settings')).toEqual({ language: 'en' });
    expect(repo.kvUpdatedAt('settings')).toBe(6);
    expect(repo.listKv('plan:')).toHaveLength(1);
    repo.insertFocusSession({ id: 'f', startedAt: 1, plannedMs: 600000, actualMs: 300000, completed: false, localDate: '2026-12-19' });
    expect(repo.listFocusSessions()[0]).toMatchObject({ id: 'f', completed: false });
    repo.insertResult(makeResult());
    repo.wipe();
    expect(repo.listResults()).toEqual([]);
    expect(repo.listFocusSessions()).toEqual([]);
    expect(repo.getKv('settings')).toBeNull();
  });

  it('rolls back a failed transaction', () => {
    const { db, repo } = setup();
    expect(() =>
      db.transaction(() => {
        repo.insertResult(makeResult({ id: 'keep-out' }));
        throw new Error('boom');
      }),
    ).toThrow('boom');
    expect(repo.listResults()).toEqual([]);
  });
});
