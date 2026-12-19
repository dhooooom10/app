import { Repository } from '@/data/repository';
import { openNodeDriver } from '@/test-utils/nodeDriver';
import { makeResult } from '@/test-utils/factories';

import { planKvMerge, resetSyncState, syncAll } from '../cloud/sync';
import type { CloudApi, RemoteFocus, RemoteKv, RemoteResult } from '../cloud/types';

/** In-memory stand-in for the Supabase tables, with the same semantics (seq cursor, ignore duplicates, LWW kv). */
function fakeCloud() {
  let seq = 0;
  const results: RemoteResult[] = [];
  const focus: RemoteFocus[] = [];
  const kv = new Map<string, RemoteKv>();
  const api = (userId: string): CloudApi => ({
    pushResults: async (rows) => {
      for (const r of rows) if (!results.some((x) => x.user_id === r.user_id && x.id === r.id)) results.push({ ...r, seq: ++seq });
    },
    pullResults: async (after, limit) => results.filter((r) => r.user_id === userId && (r.seq ?? 0) > after).slice(0, limit),
    pushFocus: async (rows) => {
      for (const r of rows) if (!focus.some((x) => x.user_id === r.user_id && x.id === r.id)) focus.push({ ...r, seq: ++seq });
    },
    pullFocus: async (after, limit) => focus.filter((r) => r.user_id === userId && (r.seq ?? 0) > after).slice(0, limit),
    listKv: async () => [...kv.values()].filter((r) => r.user_id === userId),
    upsertKv: async (rows) => {
      for (const r of rows) kv.set(`${r.user_id}:${r.key}`, r);
    },
  });
  return { api, results, focus, kv };
}

const device = () => {
  const repo = new Repository(openNodeDriver());
  repo.migrate();
  return repo;
};

describe('cloud sync', () => {
  it('converges two devices without duplicates', async () => {
    const cloud = fakeCloud();
    const a = device();
    const b = device();
    a.insertResult(makeResult({ id: '00000000-0000-4000-8000-000000000001', playedAt: 1000 }));
    a.insertResult(makeResult({ id: '00000000-0000-4000-8000-000000000002', playedAt: 2000 }));
    b.insertResult(makeResult({ id: '00000000-0000-4000-8000-000000000003', playedAt: 1500 }));
    a.insertFocusSession({ id: 'f1', startedAt: 10, plannedMs: 600000, actualMs: 600000, completed: true, localDate: '2026-12-01' });

    expect(await syncAll(cloud.api('u1'), a, 'u1')).toEqual({ up: 3, down: 0 });
    const rb = await syncAll(cloud.api('u1'), b, 'u1');
    expect(rb.up).toBe(1);
    expect(rb.down).toBe(2);
    const ra = await syncAll(cloud.api('u1'), a, 'u1');
    expect(ra).toEqual({ up: 0, down: 1 });

    const ids = (r: Repository) => r.listResults().map((x) => x.id).sort();
    expect(ids(a)).toEqual(ids(b));
    expect(ids(a)).toHaveLength(3);
    expect(b.listFocusSessions()).toHaveLength(1);
    expect(cloud.results).toHaveLength(3);

    // A further pass is a no-op.
    expect(await syncAll(cloud.api('u1'), b, 'u1')).toEqual({ up: 0, down: 0 });
  });

  it('merges profile and plans last-write-wins, never device settings', async () => {
    const cloud = fakeCloud();
    const a = device();
    const b = device();
    a.setKv('profile', { displayName: 'Old' }, 100);
    a.setKv('settings', { language: 'en' }, 100);
    a.setKv('plan:2026-12-01', { date: '2026-12-01', slots: [] }, 100);
    await syncAll(cloud.api('u1'), a, 'u1');
    b.setKv('profile', { displayName: 'New' }, 200);
    b.setKv('settings', { language: 'ar' }, 300);
    await syncAll(cloud.api('u1'), b, 'u1');
    await syncAll(cloud.api('u1'), a, 'u1');
    expect(a.getKv<{ displayName: string }>('profile')?.displayName).toBe('New');
    expect(b.getKv('plan:2026-12-01')).toEqual({ date: '2026-12-01', slots: [] });
    expect(a.getKv<{ language: string }>('settings')?.language).toBe('en');
    expect([...cloud.kv.keys()].sort()).toEqual(['u1:plan:2026-12-01', 'u1:profile']);
  });

  it('keeps accounts separate and re-uploads after switching account', async () => {
    const cloud = fakeCloud();
    const a = device();
    a.insertResult(makeResult({ id: '00000000-0000-4000-8000-000000000009' }));
    await syncAll(cloud.api('u1'), a, 'u1');
    resetSyncState(a);
    expect(await syncAll(cloud.api('u2'), a, 'u2')).toEqual({ up: 1, down: 0 });
    expect(cloud.results.filter((r) => r.user_id === 'u2')).toHaveLength(1);
    const fresh = device();
    expect((await syncAll(cloud.api('u3'), fresh, 'u3')).down).toBe(0);
  });

  it('planKvMerge ignores non-synced keys and resolves by timestamp', () => {
    const plan = planKvMerge(
      [
        { key: 'profile', value: '{}', updatedAt: 5 },
        { key: 'sync:cursor:results', value: '3', updatedAt: 9 },
        { key: 'plan:a', value: '{}', updatedAt: 1 },
      ],
      [
        { user_id: 'u', key: 'profile', value: {}, updated_at: 4 },
        { user_id: 'u', key: 'plan:a', value: {}, updated_at: 2 },
        { user_id: 'u', key: 'plan:b', value: {}, updated_at: 2 },
      ],
    );
    expect(plan.toRemote.map((x) => x.key)).toEqual(['profile']);
    expect(plan.toLocal.map((x) => x.key).sort()).toEqual(['plan:a', 'plan:b']);
  });
});
