/**
 * Minimal synchronous SQL driver interface.
 * - App: expo-sqlite (`expoDriver.ts`) on Android, iOS and web.
 * - Tests: Node's built-in `node:sqlite` (`src/test-utils/nodeDriver.ts`),
 *   so repository tests run real SQL instead of mocks.
 */
export type SqlValue = string | number | null;

export interface SqlDriver {
  exec(sql: string): void;
  run(sql: string, params?: SqlValue[]): void;
  all<T>(sql: string, params?: SqlValue[]): T[];
  /** Runs `fn` atomically: all statements commit, or none do. */
  transaction(fn: () => void): void;
  close(): void;
}
