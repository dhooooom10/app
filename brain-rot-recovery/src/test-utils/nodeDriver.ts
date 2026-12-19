import { DatabaseSync } from 'node:sqlite';

import type { SqlDriver, SqlValue } from '@/data/driver';

/** Real SQLite for tests, via Node's built-in module. Pass a file path to simulate app restarts. */
export function openNodeDriver(path = ':memory:'): SqlDriver {
  const db = new DatabaseSync(path);
  let depth = 0;
  return {
    exec: (sql) => db.exec(sql),
    run: (sql, params: SqlValue[] = []) => {
      db.prepare(sql).run(...params);
    },
    all: <T,>(sql: string, params: SqlValue[] = []) => db.prepare(sql).all(...params) as T[],
    transaction: (fn) => {
      if (depth > 0) return fn();
      depth++;
      db.exec('BEGIN');
      try {
        fn();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      } finally {
        depth--;
      }
    },
    close: () => db.close(),
  };
}
