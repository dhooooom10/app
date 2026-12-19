import * as SQLite from 'expo-sqlite';

import type { SqlDriver, SqlValue } from './driver';

export const DB_NAME = 'brain-rot-recovery.db';

export function openExpoDriver(name: string = DB_NAME): SqlDriver {
  const db = SQLite.openDatabaseSync(name);
  // WAL keeps writes durable and fast; foreign keys are not used but kept strict.
  db.execSync('PRAGMA journal_mode = WAL;');
  return {
    exec: (sql) => db.execSync(sql),
    run: (sql, params: SqlValue[] = []) => {
      db.runSync(sql, params);
    },
    all: <T,>(sql: string, params: SqlValue[] = []) => db.getAllSync<T>(sql, params),
    transaction: (fn) => db.withTransactionSync(fn),
    close: () => db.closeSync(),
  };
}
