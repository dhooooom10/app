import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';

import { AGE_PROFILES } from '@/core/catalog';
import { getRepo, reloadFromDb, useApp } from '@/state/store';

import { auth, cloudConfig, CloudError, createSupabaseApi } from './supabase';
import { resetSyncState, syncAll, type SyncReport } from './sync';
import type { CloudSession } from './types';

/**
 * Optional account & sync. The app works fully offline without it; it is
 * hidden when the build has no cloud configuration or the age group is Kids.
 */
interface CloudState {
  session: CloudSession | null;
  syncing: boolean;
  lastSync: number | null;
  lastReport: SyncReport | null;
  error: string | null;
}

export const useCloud = create<CloudState>(() => ({ session: null, syncing: false, lastSync: null, lastReport: null, error: null }));

const SESSION_KEY = 'brr.cloud.session';
const LAST_USER = 'sync:lastUser';
const LAST_SYNC = 'sync:lastSync';

export function cloudAvailable(): boolean {
  const age = useApp.getState().profile.ageGroup ?? 'adult';
  return cloudConfig() !== null && AGE_PROFILES[age].cloudAllowed;
}

async function saveSession(s: CloudSession | null) {
  const value = s ? JSON.stringify(s) : null;
  if (Platform.OS === 'web') {
    if (value) getRepo().setKv(SESSION_KEY, s);
    else getRepo().deleteKv(SESSION_KEY);
  } else if (value) await SecureStore.setItemAsync(SESSION_KEY, value);
  else await SecureStore.deleteItemAsync(SESSION_KEY);
  useCloud.setState({ session: s });
}

export async function loadSession(): Promise<void> {
  if (!cloudConfig()) return;
  try {
    const raw = Platform.OS === 'web' ? JSON.stringify(getRepo().getKv(SESSION_KEY)) : await SecureStore.getItemAsync(SESSION_KEY);
    const session = raw && raw !== 'null' ? (JSON.parse(raw) as CloudSession) : null;
    useCloud.setState({ session, lastSync: getRepo().getKv<number>(LAST_SYNC) });
  } catch {
    useCloud.setState({ session: null });
  }
}

/** Returns a valid access token, refreshing it shortly before it expires. */
async function accessToken(): Promise<string> {
  const cfg = cloudConfig();
  const s = useCloud.getState().session;
  if (!cfg || !s) throw new CloudError('not signed in', 401);
  if (s.expiresAt - Date.now() > 60_000) return s.accessToken;
  const next = await auth.refresh(cfg, s);
  await saveSession(next);
  return next.accessToken;
}

export async function requestCode(email: string): Promise<void> {
  const cfg = cloudConfig();
  if (!cfg) throw new CloudError('not configured', 0);
  await auth.sendCode(cfg, email.trim().toLowerCase());
}

export async function signIn(email: string, code: string): Promise<void> {
  const cfg = cloudConfig();
  if (!cfg) throw new CloudError('not configured', 0);
  const session = await auth.verifyCode(cfg, email.trim().toLowerCase(), code.trim());
  const repo = getRepo();
  if (repo.getKv<string>(LAST_USER) !== session.userId) {
    resetSyncState(repo);
    repo.setKv(LAST_USER, session.userId);
  }
  await saveSession(session);
  await syncNow();
}

export async function syncNow(): Promise<SyncReport | null> {
  const cfg = cloudConfig();
  const { session, syncing } = useCloud.getState();
  if (!cfg || !session || syncing || !cloudAvailable()) return null;
  useCloud.setState({ syncing: true, error: null });
  try {
    const report = await syncAll(createSupabaseApi(cfg, accessToken), getRepo(), session.userId);
    reloadFromDb();
    const now = Date.now();
    getRepo().setKv(LAST_SYNC, now);
    useCloud.setState({ syncing: false, lastSync: now, lastReport: report });
    return report;
  } catch (e) {
    if (e instanceof CloudError && e.status === 401) await saveSession(null);
    useCloud.setState({ syncing: false, error: e instanceof Error ? e.message : String(e) });
    return null;
  }
}

/** Throttled background sync (e.g. when the app returns to the foreground). */
export function syncIfDue(minIntervalMs = 10 * 60_000): void {
  const { session, lastSync } = useCloud.getState();
  if (session && (!lastSync || Date.now() - lastSync > minIntervalMs)) void syncNow();
}

export async function signOut(): Promise<void> {
  const cfg = cloudConfig();
  const s = useCloud.getState().session;
  if (cfg && s) await auth.signOut(cfg, s).catch(() => {});
  await saveSession(null);
}

/** Deletes the cloud account and all synced data. Local data stays unless deleted in Settings. */
export async function deleteCloudAccount(): Promise<void> {
  const cfg = cloudConfig();
  if (!cfg || !useCloud.getState().session) return;
  await accessToken();
  const s = useCloud.getState().session as CloudSession;
  await auth.deleteAccount(cfg, s);
  resetSyncState(getRepo());
  getRepo().deleteKv(LAST_USER);
  await saveSession(null);
}
