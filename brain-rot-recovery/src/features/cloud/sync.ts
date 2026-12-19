import { GAME_IDS } from '@/core/types';
import type { Repository } from '@/data/repository';

import { fromRemoteFocus, fromRemoteResult, toRemoteFocus, toRemoteResult, type CloudApi, type RemoteKv } from './types';

/**
 * Offline-first sync. Results and focus sessions are immutable events with
 * client-generated ids, so syncing is a union (no conflicts possible). The
 * profile and daily plans are small documents merged last-write-wins.
 * Device preferences (language, theme, text size, reminders) stay per device.
 */
export const SYNCED_KV = (key: string) => key === 'profile' || key.startsWith('plan:');

const CURSOR = { results: 'sync:cursor:results', focus: 'sync:cursor:focus' } as const;
const PAGE = 500;
const BATCH = 200;

export interface SyncReport {
  up: number;
  down: number;
}

export interface KvEntry {
  key: string;
  value: string;
  updatedAt: number;
}

/** Last-write-wins merge plan for small documents. Pure. */
export function planKvMerge(local: KvEntry[], remote: RemoteKv[]): { toLocal: RemoteKv[]; toRemote: KvEntry[] } {
  const remoteByKey = new Map(remote.filter((r) => SYNCED_KV(r.key)).map((r) => [r.key, r]));
  const toLocal: RemoteKv[] = [];
  const toRemote: KvEntry[] = [];
  const seen = new Set<string>();
  for (const l of local) {
    if (!SYNCED_KV(l.key)) continue;
    seen.add(l.key);
    const r = remoteByKey.get(l.key);
    if (!r || l.updatedAt > Number(r.updated_at)) toRemote.push(l);
    else if (Number(r.updated_at) > l.updatedAt) toLocal.push(r);
  }
  for (const r of remoteByKey.values()) if (!seen.has(r.key)) toLocal.push(r);
  return { toLocal, toRemote };
}

const validGame = new Set<string>(GAME_IDS);

/** One full sync pass: push local events, pull remote events, merge documents. */
export async function syncAll(api: CloudApi, repo: Repository, userId: string): Promise<SyncReport> {
  let up = 0;
  let down = 0;

  // 1) Push events not yet uploaded (idempotent on the server: duplicates are ignored).
  const results = repo.unsyncedResults();
  for (let i = 0; i < results.length; i += BATCH) {
    const chunk = results.slice(i, i + BATCH);
    await api.pushResults(chunk.map((r) => toRemoteResult(r, userId)));
    repo.markResultsSynced(chunk.map((r) => r.id));
    up += chunk.length;
  }
  const focus = repo.unsyncedFocusSessions();
  for (let i = 0; i < focus.length; i += BATCH) {
    const chunk = focus.slice(i, i + BATCH);
    await api.pushFocus(chunk.map((f) => toRemoteFocus(f, userId)));
    repo.markFocusSynced(chunk.map((f) => f.id));
    up += chunk.length;
  }

  // 2) Pull events added since the last pull (by server sequence number).
  let cursor = repo.getKv<number>(CURSOR.results) ?? 0;
  for (;;) {
    const page = await api.pullResults(cursor, PAGE);
    for (const row of page) {
      if (validGame.has(row.game_id) && repo.insertResult(fromRemoteResult(row), true)) down++;
      cursor = Math.max(cursor, Number(row.seq ?? cursor));
    }
    repo.setKv(CURSOR.results, cursor);
    if (page.length < PAGE) break;
  }
  let fcursor = repo.getKv<number>(CURSOR.focus) ?? 0;
  for (;;) {
    const page = await api.pullFocus(fcursor, PAGE);
    for (const row of page) {
      repo.insertFocusSession(fromRemoteFocus(row), true);
      fcursor = Math.max(fcursor, Number(row.seq ?? fcursor));
    }
    repo.setKv(CURSOR.focus, fcursor);
    if (page.length < PAGE) break;
  }

  // 3) Documents, last write wins.
  const { toLocal, toRemote } = planKvMerge(repo.listKvEntries(), await api.listKv());
  for (const r of toLocal) repo.setKvRaw(r.key, JSON.stringify(r.value), Number(r.updated_at));
  if (toRemote.length) {
    await api.upsertKv(toRemote.map((l) => ({ user_id: userId, key: l.key, value: JSON.parse(l.value), updated_at: l.updatedAt })));
  }
  return { up, down: down + toLocal.length };
}

/** Called when a different account signs in on this device. */
export function resetSyncState(repo: Repository): void {
  repo.resetSyncFlags();
  repo.deleteKv(CURSOR.results);
  repo.deleteKv(CURSOR.focus);
}
