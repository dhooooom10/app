import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

import type { SqlDriver, SqlValue } from './driver';

export const DB_NAME = 'brain-rot-recovery.db';

/**
 * Web only: expo-sqlite runs in a worker there, and its synchronous calls fail until that worker has loaded
 * (seen once in 225 cold page loads of the evidence capture under load, as the startup error screen).
 * expo-sqlite's advice is to await one async open first. Native opens synchronously, so this resolves at once.
 */
export function storageReady(name: string = DB_NAME): Promise<void> {
  if (Platform.OS !== 'web') return Promise.resolve();
  return SQLite.openDatabaseAsync(name).then(() => undefined);
}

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
