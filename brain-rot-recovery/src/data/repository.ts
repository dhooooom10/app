import type { FocusSessionRecord, GameId, PlayContext, ResultRecord, Skill } from '@/core/types';

import type { SqlDriver } from './driver';

/**
 * Schema migrations, applied in order and tracked with `PRAGMA user_version`.
 * Results are append-only events; everything else (XP, levels, streaks,
 * achievements, analytics) is derived from them in `src/core`.
 */
export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS results (
     id TEXT PRIMARY KEY NOT NULL,
     game_id TEXT NOT NULL,
     skill TEXT NOT NULL,
     context TEXT NOT NULL,
     level INTEGER NOT NULL,
     correct INTEGER NOT NULL,
     total INTEGER NOT NULL,
     attempts INTEGER,
     accuracy REAL NOT NULL,
     performance REAL NOT NULL,
     score INTEGER NOT NULL,
     xp INTEGER NOT NULL,
     duration_ms INTEGER NOT NULL,
     mean_rt_ms INTEGER,
     played_at INTEGER NOT NULL,
     local_date TEXT NOT NULL,
     plan_date TEXT,
     plan_slot INTEGER,
     plan_size INTEGER,
     synced INTEGER NOT NULL DEFAULT 0
   );
   CREATE INDEX IF NOT EXISTS idx_results_played_at ON results (played_at);
   CREATE INDEX IF NOT EXISTS idx_results_game ON results (game_id);
   CREATE TABLE IF NOT EXISTS focus_sessions (
     id TEXT PRIMARY KEY NOT NULL,
     started_at INTEGER NOT NULL,
     planned_ms INTEGER NOT NULL,
     actual_ms INTEGER NOT NULL,
     completed INTEGER NOT NULL,
     local_date TEXT NOT NULL,
     synced INTEGER NOT NULL DEFAULT 0
   );
   CREATE TABLE IF NOT EXISTS kv (
     key TEXT PRIMARY KEY NOT NULL,
     value TEXT NOT NULL,
     updated_at INTEGER NOT NULL
   );`,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

interface ResultRow {
  id: string;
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
  synced: number;
}

interface FocusRow {
  id: string;
  started_at: number;
  planned_ms: number;
  actual_ms: number;
  completed: number;
  local_date: string;
}

const toResult = (r: ResultRow): ResultRecord => ({
  id: r.id,
  gameId: r.game_id as GameId,
  skill: r.skill as Skill,
  context: r.context as PlayContext,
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
  playedAt: r.played_at,
  localDate: r.local_date,
  planDate: r.plan_date,
  planSlot: r.plan_slot,
  planSize: r.plan_size,
});

const toFocus = (r: FocusRow): FocusSessionRecord => ({
  id: r.id,
  startedAt: r.started_at,
  plannedMs: r.planned_ms,
  actualMs: r.actual_ms,
  completed: r.completed === 1,
  localDate: r.local_date,
});

export class Repository {
  constructor(private readonly db: SqlDriver) {}

  migrate(): void {
    const [{ user_version: current }] = this.db.all<{ user_version: number }>('PRAGMA user_version');
    for (let v = current; v < MIGRATIONS.length; v++) {
      this.db.transaction(() => {
        this.db.exec(MIGRATIONS[v]);
        this.db.exec(`PRAGMA user_version = ${v + 1}`);
      });
    }
  }

  // ── Results ────────────────────────────────────────────────────────────
  /** Inserts a result; returns false when it already existed (idempotent for sync). */
  insertResult(r: ResultRecord, synced = false): boolean {
    this.db.run(
      `INSERT OR IGNORE INTO results (id, game_id, skill, context, level, correct, total, attempts,
        accuracy, performance, score, xp, duration_ms, mean_rt_ms, played_at, local_date,
        plan_date, plan_slot, plan_size, synced)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        r.id,
        r.gameId,
        r.skill,
        r.context,
        r.level,
        r.correct,
        r.total,
        r.attempts,
        r.accuracy,
        r.performance,
        r.score,
        r.xp,
        r.durationMs,
        r.meanRtMs,
        r.playedAt,
        r.localDate,
        r.planDate,
        r.planSlot,
        r.planSize,
        synced ? 1 : 0,
      ],
    );
    return this.db.all<{ n: number }>('SELECT changes() AS n')[0].n > 0;
  }

  listResults(): ResultRecord[] {
    return this.db.all<ResultRow>('SELECT * FROM results ORDER BY played_at ASC, id ASC').map(toResult);
  }

  countResults(): number {
    return this.db.all<{ n: number }>('SELECT COUNT(*) AS n FROM results')[0].n;
  }

  unsyncedResults(): ResultRecord[] {
    return this.db
      .all<ResultRow>('SELECT * FROM results WHERE synced = 0 ORDER BY played_at ASC')
      .map(toResult);
  }

  markResultsSynced(ids: string[]): void {
    if (ids.length === 0) return;
    this.db.transaction(() => {
      for (const id of ids) this.db.run('UPDATE results SET synced = 1 WHERE id = ?', [id]);
    });
  }

  // ── Focus sessions (Digital Wellness) ─────────────────────────────────
  insertFocusSession(s: FocusSessionRecord, synced = false): void {
    this.db.run(
      `INSERT OR IGNORE INTO focus_sessions (id, started_at, planned_ms, actual_ms, completed, local_date, synced)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [s.id, s.startedAt, s.plannedMs, s.actualMs, s.completed ? 1 : 0, s.localDate, synced ? 1 : 0],
    );
  }

  listFocusSessions(): FocusSessionRecord[] {
    return this.db.all<FocusRow>('SELECT * FROM focus_sessions ORDER BY started_at ASC').map(toFocus);
  }

  unsyncedFocusSessions(): FocusSessionRecord[] {
    return this.db.all<FocusRow>('SELECT * FROM focus_sessions WHERE synced = 0').map(toFocus);
  }

  markFocusSynced(ids: string[]): void {
    if (ids.length === 0) return;
    this.db.transaction(() => {
      for (const id of ids) this.db.run('UPDATE focus_sessions SET synced = 1 WHERE id = ?', [id]);
    });
  }

  // ── Key/value documents (settings, profile, plans, sync state) ─────────
  getKv<T>(key: string): T | null {
    const rows = this.db.all<{ value: string }>('SELECT value FROM kv WHERE key = ?', [key]);
    if (rows.length === 0) return null;
    try {
      return JSON.parse(rows[0].value) as T;
    } catch {
      return null;
    }
  }

  setKv(key: string, value: unknown, updatedAt: number = Date.now()): void {
    this.db.run(
      `INSERT INTO kv (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [key, JSON.stringify(value), updatedAt],
    );
  }

  kvUpdatedAt(key: string): number | null {
    const rows = this.db.all<{ updated_at: number }>('SELECT updated_at FROM kv WHERE key = ?', [key]);
    return rows.length ? rows[0].updated_at : null;
  }

  listKv(prefix: string): { key: string; value: unknown }[] {
    return this.db
      .all<{ key: string; value: string }>('SELECT key, value FROM kv WHERE key LIKE ? ORDER BY key', [`${prefix}%`])
      .map((r) => ({ key: r.key, value: JSON.parse(r.value) }));
  }

  /** Raw entries with their timestamps (used by sync, last-write-wins). */
  listKvEntries(prefix = ''): { key: string; value: string; updatedAt: number }[] {
    return this.db
      .all<{ key: string; value: string; updated_at: number }>('SELECT key, value, updated_at FROM kv WHERE key LIKE ? ORDER BY key', [`${prefix}%`])
      .map((r) => ({ key: r.key, value: r.value, updatedAt: r.updated_at }));
  }

  /** Sets a raw JSON value with a given timestamp (used when pulling from the cloud). */
  setKvRaw(key: string, json: string, updatedAt: number): void {
    this.db.run(
      `INSERT INTO kv (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [key, json, updatedAt],
    );
  }

  /** Marks everything as not yet uploaded (e.g. after signing in to a different account). */
  resetSyncFlags(): void {
    this.db.transaction(() => {
      this.db.run('UPDATE results SET synced = 0');
      this.db.run('UPDATE focus_sessions SET synced = 0');
    });
  }

  deleteKv(key: string): void {
    this.db.run('DELETE FROM kv WHERE key = ?', [key]);
  }

  /** Erases every local record (used by "Delete my data"). */
  wipe(): void {
    this.db.transaction(() => {
      this.db.run('DELETE FROM results');
      this.db.run('DELETE FROM focus_sessions');
      this.db.run('DELETE FROM kv');
    });
  }
}
