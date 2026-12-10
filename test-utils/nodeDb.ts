// Test-only adapter: Node's built-in SQLite behind the same Db interface as expo-sqlite.
import { DatabaseSync } from 'node:sqlite';
import type { Db } from '../src/db/types';

export function memoryDb(): Db {
  const d = new DatabaseSync(':memory:');
  return {
    async execAsync(sql) {
      d.exec(sql);
    },
    async runAsync(sql, params = []) {
      const r = d.prepare(sql).run(...params);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    async getAllAsync<T>(sql: string, params: any[] = []) {
      return d.prepare(sql).all(...params) as T[];
    },
    async getFirstAsync<T>(sql: string, params: any[] = []) {
      return (d.prepare(sql).get(...params) as T) ?? null;
    },
    async withTransactionAsync(task) {
      d.exec('BEGIN');
      try {
        await task();
        d.exec('COMMIT');
      } catch (e) {
        d.exec('ROLLBACK');
        throw e;
      }
    },
  };
}
