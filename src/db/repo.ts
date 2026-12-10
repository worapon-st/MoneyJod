// All reads aggregate inside SQLite (SUM/GROUP BY) so JS never scans every record.
import { seedCategories } from './schema';
import {
  computeStats,
  daysInMonth,
  fillSeries,
  makeTotals,
  minusDays,
  monthEnd,
  monthStart,
  parts,
  prevMonth,
  todayISO,
  withPercent,
} from './stats';
import type {
  Category,
  Db,
  HomeData,
  Point,
  Scope,
  Stats,
  Summary,
  Totals,
  Transaction,
  TransactionInput,
  TxFilter,
  TxType,
} from './types';

const TX_SELECT = `
SELECT t.id, t.type, t.amount, t.category_id AS categoryId, t.note, t.date,
       t.attachment_uri AS attachment, t.created_at AS createdAt,
       c.name_th AS catTh, c.name_en AS catEn, c.icon AS catIcon, c.color AS catColor
FROM transactions t JOIN categories c ON c.id = t.category_id`;

const SUM_INCOME = "COALESCE(SUM(CASE WHEN type='INCOME' THEN amount END),0)";
const SUM_EXPENSE = "COALESCE(SUM(CASE WHEN type='EXPENSE' THEN amount END),0)";

/** One row in the Google Sheet. */
export interface SheetRow {
  id: number;
  date: string;
  type: TxType;
  category: string;
  amount: number; // satang
  note: string;
  hasImage: boolean;
}

const SHEET_SELECT = `
SELECT t.id, t.date, t.type, t.amount, t.note, t.attachment_uri IS NOT NULL AS hasImage,
       CASE WHEN c.name_th = c.name_en THEN c.name_th ELSE c.name_th || ' / ' || c.name_en END AS category
FROM transactions t JOIN categories c ON c.id = t.category_id`;

const toSheetRow = (r: any): SheetRow => ({ ...r, hasImage: !!r.hasImage });

function range(scope: Scope, y: number, m: number): [string, string] {
  return scope === 'year' ? [`${y}-01-01`, `${y}-12-31`] : [monthStart(y, m), monthEnd(y, m)];
}

export function createRepo(db: Db) {
  async function totals(from: string, to: string): Promise<Totals & { count: number }> {
    const r = await db.getFirstAsync<{ income: number; expense: number; count: number }>(
      `SELECT ${SUM_INCOME} AS income, ${SUM_EXPENSE} AS expense, COUNT(*) AS count
       FROM transactions WHERE date BETWEEN ? AND ?`,
      [from, to],
    );
    return { ...makeTotals(r?.income ?? 0, r?.expense ?? 0), count: r?.count ?? 0 };
  }

  async function byCategory(from: string, to: string, type: TxType) {
    const rows = await db.getAllAsync<{
      categoryId: number;
      nameTh: string;
      nameEn: string;
      icon: string;
      color: string;
      amount: number;
    }>(
      `SELECT c.id AS categoryId, c.name_th AS nameTh, c.name_en AS nameEn, c.icon, c.color,
              SUM(t.amount) AS amount
       FROM transactions t JOIN categories c ON c.id = t.category_id
       WHERE t.date BETWEEN ? AND ? AND t.type = ?
       GROUP BY c.id`,
      [from, to, type],
    );
    return withPercent(rows);
  }

  /** Latest op per record wins; seq lets an ack skip entries re-queued mid-push. */
  const enqueue = (sql: string, args: any[]) =>
    db.runAsync(
      `INSERT INTO sync_queue (tx_id, op, seq) ${sql}
       ON CONFLICT(tx_id) DO UPDATE SET op = excluded.op, seq = excluded.seq`,
      args,
    );
  const nextSeq = '(SELECT COALESCE(MAX(seq),0)+1 FROM sync_queue)';
  const queue = (id: number, op: 'upsert' | 'delete') => enqueue(`VALUES (?, ?, ${nextSeq})`, [id, op]);

  async function summary(scope: Scope, y: number, m: number): Promise<Summary> {
    const [from, to] = range(scope, y, m);
    // day = chars 9-10, month = chars 6-7
    const keyExpr = scope === 'year' ? 'CAST(substr(date,6,2) AS INTEGER)' : 'CAST(substr(date,9,2) AS INTEGER)';
    const [t, series, inc, exp] = await Promise.all([
      totals(from, to),
      db.getAllAsync<Point>(
        `SELECT ${keyExpr} AS key, ${SUM_INCOME} AS income, ${SUM_EXPENSE} AS expense
         FROM transactions WHERE date BETWEEN ? AND ? GROUP BY key`,
        [from, to],
      ),
      byCategory(from, to, 'INCOME'),
      byCategory(from, to, 'EXPENSE'),
    ]);
    return {
      scope,
      year: y,
      month: m,
      totals: makeTotals(t.income, t.expense),
      count: t.count,
      series: fillSeries(series, scope === 'year' ? 12 : daysInMonth(y, m)),
      incomeByCategory: inc,
      expenseByCategory: exp,
    };
  }

  const repo = {
    // ---------- categories ----------
    async categories(): Promise<Category[]> {
      const rows = await db.getAllAsync<any>(
        `SELECT id, name_th AS nameTh, name_en AS nameEn, type, icon, color, sort_order AS sortOrder, archived
         FROM categories ORDER BY type, sort_order, id`,
      );
      return rows.map(r => ({ ...r, archived: !!r.archived }));
    },

    async addCategory(c: { name: string; type: TxType; icon: string; color: string }) {
      const next = await db.getFirstAsync<{ n: number }>(
        'SELECT COALESCE(MAX(sort_order),-1)+1 AS n FROM categories WHERE type = ?',
        [c.type],
      );
      const name = c.name.trim();
      const r = await db.runAsync(
        'INSERT INTO categories (name_th, name_en, type, icon, color, sort_order) VALUES (?,?,?,?,?,?)',
        [name, name, c.type, c.icon, c.color, next?.n ?? 0],
      );
      return r.lastInsertRowId;
    },

    /** Renaming sets both language names (user-defined names aren't translated). */
    async updateCategory(c: { id: number; name?: string; icon: string; color: string }) {
      if (c.name != null) {
        const name = c.name.trim();
        await db.runAsync('UPDATE categories SET name_th=?, name_en=?, icon=?, color=? WHERE id=?', [
          name,
          name,
          c.icon,
          c.color,
          c.id,
        ]);
        await enqueue(`SELECT id, 'upsert', ${nextSeq} FROM transactions WHERE category_id = ?`, [c.id]);
      } else {
        await db.runAsync('UPDATE categories SET icon=?, color=? WHERE id=?', [c.icon, c.color, c.id]);
      }
    },

    /** Archives a category that has records, deletes it otherwise. */
    async removeCategory(id: number): Promise<'archived' | 'deleted'> {
      const used = await db.getFirstAsync<{ n: number }>(
        'SELECT COUNT(*) AS n FROM transactions WHERE category_id = ?',
        [id],
      );
      if ((used?.n ?? 0) > 0) {
        await db.runAsync('UPDATE categories SET archived = 1 WHERE id = ?', [id]);
        return 'archived';
      }
      await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
      return 'deleted';
    },

    async restoreCategory(id: number) {
      await db.runAsync('UPDATE categories SET archived = 0 WHERE id = ?', [id]);
    },

    async reorderCategories(ids: number[]) {
      await db.withTransactionAsync(async () => {
        for (let i = 0; i < ids.length; i++) {
          await db.runAsync('UPDATE categories SET sort_order = ? WHERE id = ?', [i, ids[i]]);
        }
      });
    },

    // ---------- records ----------
    async addTransaction(t: TransactionInput, now = Date.now()) {
      const r = await db.runAsync(
        `INSERT INTO transactions (type, amount, category_id, note, date, attachment_uri, created_at)
         VALUES (?,?,?,?,?,?,?)`,
        [t.type, t.amount, t.categoryId, t.note.trim(), t.date, t.attachment, now],
      );
      await queue(r.lastInsertRowId, 'upsert');
      return r.lastInsertRowId;
    },

    async updateTransaction(id: number, t: TransactionInput) {
      await db.runAsync(
        `UPDATE transactions SET type=?, amount=?, category_id=?, note=?, date=?, attachment_uri=? WHERE id=?`,
        [t.type, t.amount, t.categoryId, t.note.trim(), t.date, t.attachment, id],
      );
      await queue(id, 'upsert');
    },

    async deleteTransaction(id: number) {
      await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
      await queue(id, 'delete');
    },

    getTransaction(id: number) {
      return db.getFirstAsync<Transaction>(`${TX_SELECT} WHERE t.id = ?`, [id]);
    },

    transactions(f: TxFilter = {}) {
      const where: string[] = [];
      const args: any[] = [];
      if (f.from) { where.push('t.date >= ?'); args.push(f.from); }
      if (f.to) { where.push('t.date <= ?'); args.push(f.to); }
      if (f.type) { where.push('t.type = ?'); args.push(f.type); }
      if (f.categoryId != null) { where.push('t.category_id = ?'); args.push(f.categoryId); }
      if (f.search?.trim()) { where.push('t.note LIKE ?'); args.push(`%${f.search.trim()}%`); }
      const sql =
        TX_SELECT +
        (where.length ? ' WHERE ' + where.join(' AND ') : '') +
        ' ORDER BY t.date DESC, t.created_at DESC, t.id DESC' +
        (f.limit ? ` LIMIT ${Math.floor(f.limit)}` : '');
      return db.getAllAsync<Transaction>(sql, args);
    },

    // ---------- summaries ----------
    summary,

    async stats(scope: Scope, y: number, m: number, today = todayISO()): Promise<Stats> {
      const prev = scope === 'year' ? { y: y - 1, m } : prevMonth(y, m);
      const [cur, p] = await Promise.all([summary(scope, y, m), totals(...range(scope, prev.y, prev.m))]);
      return computeStats(cur, makeTotals(p.income, p.expense), today);
    },

    async home(today = todayISO()): Promise<HomeData> {
      const { y, m, d } = parts(today);
      const from7 = minusDays(today, 6);
      const [t, toDate, days, recent] = await Promise.all([
        totals(monthStart(y, m), monthEnd(y, m)),
        totals(monthStart(y, m), today),
        db.getAllAsync<{ date: string; income: number; expense: number }>(
          `SELECT date, ${SUM_INCOME} AS income, ${SUM_EXPENSE} AS expense
           FROM transactions WHERE date BETWEEN ? AND ? GROUP BY date`,
          [from7, today],
        ),
        repo.transactions({ limit: 5 }),
      ]);
      const byDate = new Map(days.map(r => [r.date, r]));
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = minusDays(today, 6 - i);
        return byDate.get(date) ?? { date, income: 0, expense: 0 };
      });
      const avgDailyExpense = Math.floor(toDate.expense / d);
      return {
        today,
        year: y,
        month: m,
        totals: makeTotals(t.income, t.expense),
        avgDailyExpense,
        projectedExpense: avgDailyExpense * daysInMonth(y, m),
        last7Days,
        recent,
      };
    },

    // ---------- settings / maintenance ----------
    async getSetting(key: string) {
      const r = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
      return r?.value ?? null;
    },

    async setSetting(key: string, value: string) {
      await db.runAsync(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        [key, value],
      );
    },

    async attachmentUris(): Promise<string[]> {
      const rows = await db.getAllAsync<{ u: string }>(
        'SELECT attachment_uri AS u FROM transactions WHERE attachment_uri IS NOT NULL',
      );
      return rows.map(r => r.u);
    },

    async clearAll() {
      await db.withTransactionAsync(async () => {
        await db.execAsync(
          "DELETE FROM transactions; DELETE FROM categories; DELETE FROM sync_queue; DELETE FROM sqlite_sequence WHERE name IN ('transactions','categories');",
        );
        // IDs restart from 1, so the sheet must be rebuilt rather than patched.
        await repo.setSetting('sheetNeedsFull', '1');
        await seedCategories(db);
      });
    },

    // ---------- Google Sheets sync ----------
    /** Up to `limit` queued changes, oldest first. A queued upsert whose record is gone becomes a delete. */
    async syncBatch(limit = 300) {
      const q = await db.getAllAsync<{ txId: number; op: string; seq: number }>(
        'SELECT tx_id AS txId, op, seq FROM sync_queue ORDER BY seq LIMIT ?',
        [limit],
      );
      const ups = q.filter(e => e.op === 'upsert').map(e => e.txId);
      const rows = ups.length
        ? (await db.getAllAsync<any>(`${SHEET_SELECT} WHERE t.id IN (${ups.map(() => '?').join(',')})`, ups)).map(toSheetRow)
        : [];
      const found = new Set(rows.map(r => r.id));
      const deletes = q.filter(e => e.op === 'delete' || !found.has(e.txId)).map(e => e.txId);
      return { rows, deletes, entries: q.map(({ txId, seq }) => ({ txId, seq })) };
    },

    /** Removes pushed entries unless they were re-queued since (higher seq). */
    async syncAck(entries: { txId: number; seq: number }[]) {
      await db.withTransactionAsync(async () => {
        for (const e of entries) await db.runAsync('DELETE FROM sync_queue WHERE tx_id = ? AND seq <= ?', [e.txId, e.seq]);
      });
    },

    async syncPendingCount() {
      return (await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM sync_queue'))?.n ?? 0;
    },

    /** Everything, for a full rebuild. Returns the queue position it covers. */
    async syncAll() {
      const seq = (await db.getFirstAsync<{ s: number }>('SELECT COALESCE(MAX(seq),0) AS s FROM sync_queue'))?.s ?? 0;
      const rows = (await db.getAllAsync<any>(`${SHEET_SELECT} ORDER BY t.id`)).map(toSheetRow);
      return { rows, seq };
    },

    async syncAckUpTo(seq: number) {
      await db.runAsync('DELETE FROM sync_queue WHERE seq <= ?', [seq]);
    },

    /** Dev helper: ~N random records spread over the last 14 months. */
    async seedDemo(n = 600, today = todayISO()) {
      const cats = await repo.categories();
      const inc = cats.filter(c => c.type === 'INCOME' && !c.archived);
      const exp = cats.filter(c => c.type === 'EXPENSE' && !c.archived);
      let seed = 42;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      await db.withTransactionAsync(async () => {
        for (let i = 0; i < n; i++) {
          const date = minusDays(today, Math.floor(rnd() * 420));
          const income = i % 12 === 0;
          const c = income ? inc[Math.floor(rnd() * inc.length)] : exp[Math.floor(rnd() * exp.length)];
          const amount = income ? 1500000 + Math.floor(rnd() * 3000000) : 3000 + Math.floor(rnd() * 150000);
          await repo.addTransaction(
            { type: c.type, amount, categoryId: c.id, note: income ? '' : 'demo', date, attachment: null },
            Date.now() + i,
          );
        }
      });
    },
  };
  return repo;
}

export type Repo = ReturnType<typeof createRepo>;
