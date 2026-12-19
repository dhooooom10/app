import type { FocusSessionRecord, ResultRecord } from '@/core/types';

/** A signed-in cloud session (tokens are kept in the device's secure storage). */
export interface CloudSession {
  accessToken: string;
  refreshToken: string;
  /** Epoch ms when the access token expires. */
  expiresAt: number;
  userId: string;
  email: string;
}

/** Row shapes of the remote tables (snake_case, like the local SQLite schema). */
export interface RemoteResult {
  seq?: number;
  id: string;
  user_id: string;
  game_id: string;
  skill: string;
  context: string;
  level: number;
  correct: number;
  total: number;
  attempts: number | null;
  accuracy: number;
  performance: number;
  score: number;
  xp: number;
  duration_ms: number;
  mean_rt_ms: number | null;
  played_at: number;
  local_date: string;
  plan_date: string | null;
  plan_slot: number | null;
  plan_size: number | null;
}

export interface RemoteFocus {
  seq?: number;
  id: string;
  user_id: string;
  started_at: number;
  planned_ms: number;
  actual_ms: number;
  completed: boolean;
  local_date: string;
}

export interface RemoteKv {
  user_id: string;
  key: string;
  value: unknown;
  updated_at: number;
}

/** Data operations the sync engine needs (implemented over Supabase REST, faked in tests). */
export interface CloudApi {
  pushResults(rows: RemoteResult[]): Promise<void>;
  pullResults(afterSeq: number, limit: number): Promise<RemoteResult[]>;
  pushFocus(rows: RemoteFocus[]): Promise<void>;
  pullFocus(afterSeq: number, limit: number): Promise<RemoteFocus[]>;
  listKv(): Promise<RemoteKv[]>;
  upsertKv(rows: RemoteKv[]): Promise<void>;
}

export const toRemoteResult = (r: ResultRecord, userId: string): RemoteResult => ({
  id: r.id,
  user_id: userId,
  game_id: r.gameId,
  skill: r.skill,
  context: r.context,
  level: r.level,
  correct: r.correct,
  total: r.total,
  attempts: r.attempts,
  accuracy: r.accuracy,
  performance: r.performance,
  score: r.score,
  xp: r.xp,
  duration_ms: r.durationMs,
  mean_rt_ms: r.meanRtMs,
  played_at: r.playedAt,
  local_date: r.localDate,
  plan_date: r.planDate,
  plan_slot: r.planSlot,
  plan_size: r.planSize,
});

export const fromRemoteResult = (r: RemoteResult): ResultRecord => ({
  id: r.id,
  gameId: r.game_id as ResultRecord['gameId'],
  skill: r.skill as ResultRecord['skill'],
  context: r.context as ResultRecord['context'],
  level: r.level,
  correct: r.correct,
  total: r.total,
  attempts: r.attempts,
  accuracy: r.accuracy,
  performance: r.performance,
  score: r.score,
  xp: r.xp,
  durationMs: r.duration_ms,
  meanRtMs: r.mean_rt_ms,
  playedAt: Number(r.played_at),
  localDate: r.local_date,
  planDate: r.plan_date,
  planSlot: r.plan_slot,
  planSize: r.plan_size,
});

export const toRemoteFocus = (f: FocusSessionRecord, userId: string): RemoteFocus => ({
  id: f.id,
  user_id: userId,
  started_at: f.startedAt,
  planned_ms: f.plannedMs,
  actual_ms: f.actualMs,
  completed: f.completed,
  local_date: f.localDate,
});

export const fromRemoteFocus = (f: RemoteFocus): FocusSessionRecord => ({
  id: f.id,
  startedAt: Number(f.started_at),
  plannedMs: f.planned_ms,
  actualMs: f.actual_ms,
  completed: !!f.completed,
  localDate: f.local_date,
});
