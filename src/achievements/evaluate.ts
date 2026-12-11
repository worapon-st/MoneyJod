// Works out which achievements are unlocked. Totals come from SQL (GROUP BY day / month); JS only
// walks the per-day and per-month rows, never every record. Amounts are satang.
import type { Db } from '../db/types';
import { daysInMonth, todayISO } from '../db/stats';
import { ACHIEVEMENTS } from './defs';
import type { EventLog } from './events';

/** Every tab, for Grand Tour. */
export const TAB_NAMES = ['Home', 'Statistics', 'Achievements', 'History', 'Settings'];

export interface Progress {
  done: boolean;
  /** Current value toward the def's goal. */
  value?: number;
}
export type Results = Record<string, Progress>;

// Default categories are seeded first, so their ids are fixed (clearAll resets the sequence).
const CAT = { salary: 1, bonus: 2, freelance: 3, gift: 4, food: 6, transport: 7, fun: 11, otherEx: 12 };
const DEFAULT_INCOME = [1, 2, 3, 4, 5];
const DEFAULT_EXPENSE = [6, 7, 8, 9, 10, 11, 12];
const THB = 100;

const LOCAL = "date(created_at/1000,'unixepoch','localtime')";
const HOUR = "CAST(strftime('%H',created_at/1000,'unixepoch','localtime') AS INTEGER)";

const dayNo = (iso: string) => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86_400_000);
const ymNo = (ym: string) => +ym.slice(0, 4) * 12 + +ym.slice(5, 7) - 1;
/** Monday-based week number. */
const weekNo = (d: number) => Math.floor((d + 3) / 7);
/** 0 = Sunday … 6 = Saturday. */
const weekday = (d: number) => (d + 4) % 7;

/**
 * Longest run of rows with consecutive keys where `ok` holds. `ok` gets the previous row only
 * when it is the key right before, so "beats last month" can't hop over a gap.
 */
function longestRun<T>(rows: T[], key: (r: T) => number, ok: (r: T, prev?: T) => boolean) {
  let best = 0;
  let run = 0;
  let prev: T | undefined;
  for (const r of rows) {
    const consecutive = prev !== undefined && key(r) === key(prev) + 1;
    if (!ok(r, consecutive ? prev : undefined)) run = 0;
    else run = consecutive && run > 0 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = r;
  }
  return best;
}

export async function evaluate(
  db: Db,
  settings: { sheetUrl?: string | null; lastSync?: string | null } = {},
  today = todayISO(),
  events: EventLog = {},
): Promise<Results> {
  const thisYm = today.slice(0, 7);
  const todayNo = dayNo(today);

  const [agg, days, months, catMonths, cats, pending] = await Promise.all([
    db.getFirstAsync<any>(`
      SELECT COUNT(*) n,
        COALESCE(SUM(type='INCOME'),0) nIn,
        COALESCE(SUM(type='EXPENSE'),0) nEx,
        COALESCE(SUM(note<>''),0) notes,
        COALESCE(SUM(attachment_uri IS NOT NULL),0) receipts,
        COALESCE(MAX(length(note)),0) longest,
        COALESCE(MAX(CASE WHEN type='EXPENSE' THEN amount END),0) maxEx,
        COALESCE(SUM(type='EXPENSE' AND amount<${50 * THB}),0) small,
        COALESCE(SUM(amount IN (${999 * THB},${9999 * THB})),0) lucky,
        COALESCE(SUM(amount IN (${1000 * THB},${5000 * THB},${10000 * THB})),0) round,
        COALESCE(SUM(julianday(${LOCAL}) - julianday(date) >= 30),0) backfill,
        COALESCE(SUM(date = ${LOCAL}),0) sameDay,
        COALESCE(SUM(${HOUR} BETWEEN 4 AND 5),0) early,
        COALESCE(SUM(${HOUR} < 4),0) night,
        COALESCE(SUM(${LOCAL} = ?),0) savedToday,
        COALESCE(SUM(substr(date,6)='01-01'),0) newYear,
        COALESCE(SUM(substr(date,6) BETWEEN '04-13' AND '04-15'),0) songkran,
        COALESCE(SUM(CASE WHEN type='INCOME' THEN amount ELSE -amount END),0) balance,
        MIN(date) first
      FROM transactions`, [today]),
    db.getAllAsync<{ date: string; n: number; ex: number; noted: number }>(
      `SELECT date, COUNT(*) n, SUM(type='EXPENSE') ex, SUM(note<>'') noted FROM transactions GROUP BY date ORDER BY date`,
    ),
    db.getAllAsync<{ ym: string; inc: number; exp: number; n: number; nEx: number; days: number; big: number; bigShot: number; incCats: number }>(`
      SELECT substr(date,1,7) ym,
        COALESCE(SUM(CASE WHEN type='INCOME' THEN amount END),0) inc,
        COALESCE(SUM(CASE WHEN type='EXPENSE' THEN amount END),0) exp,
        COUNT(*) n, SUM(type='EXPENSE') nEx, COUNT(DISTINCT date) days,
        SUM(type='EXPENSE' AND amount>=${1000 * THB}) big,
        SUM(type='EXPENSE' AND amount>=${1000 * THB} AND attachment_uri IS NOT NULL) bigShot,
        COUNT(DISTINCT CASE WHEN type='INCOME' THEN category_id END) incCats
      FROM transactions GROUP BY ym ORDER BY ym`),
    db.getAllAsync<{ ym: string; cat: number; type: string; total: number }>(
      `SELECT substr(date,1,7) ym, category_id cat, type, SUM(amount) total FROM transactions GROUP BY ym, category_id, type`,
    ),
    db.getAllAsync<{ id: number; archived: number; used: number }>(
      `SELECT c.id, c.archived, EXISTS(SELECT 1 FROM transactions t WHERE t.category_id=c.id) used FROM categories c`,
    ),
    db.getFirstAsync<{ n: number }>('SELECT COUNT(*) n FROM sync_queue'),
  ]);

  const r: Results = {};
  const set = (id: string, done: boolean, value?: number) => (r[id] = { done, value });
  const count = (id: string, value: number, goal: number) => set(id, value >= goal, value);

  // ----- counts -----
  const n = agg?.n ?? 0;
  set('first_expense', agg.nEx > 0);
  set('first_income', agg.nIn > 0);
  set('first_receipt', agg.receipts > 0);
  set('first_note', agg.notes > 0);
  for (const g of [10, 50, 100, 250, 500, 1000, 2500]) count(`records_${g}`, n, g);
  count('income_12', agg.nIn, 12);
  count('receipts_10', agg.receipts, 10);
  count('receipts_50', agg.receipts, 50);
  count('receipts_200', agg.receipts, 200);
  count('notes_50', agg.notes, 50);
  count('small_change', agg.small, 20);
  count('same_day_50', agg.sameDay, 50);
  set('long_note', agg.longest >= 100);
  set('big_ticket', agg.maxEx >= 10_000 * THB);
  set('lucky_nine', agg.lucky > 0);
  set('round_number', agg.round > 0);
  set('backfill', agg.backfill > 0);
  set('early_bird', agg.early > 0);
  set('night_owl', agg.night > 0);
  set('new_year', agg.newYear > 0);
  set('songkran', agg.songkran > 0);
  set('anniversary', !!agg.first && todayNo - dayNo(agg.first) >= 365 && agg.savedToday > 0);
  const balance = Math.max(0, Math.floor(agg.balance / THB));
  count('balance_10k', balance, 10_000);
  count('balance_100k', balance, 100_000);
  count('balance_1m', balance, 1_000_000);

  // ----- days -----
  const d = days.map(x => ({ ...x, no: dayNo(x.date) }));
  const streak = longestRun(d, x => x.no, () => true);
  for (const g of [3, 7, 14, 30, 60, 100, 365]) count(`streak_${g}`, streak, g);
  count('busy_day', d.reduce((m, x) => Math.max(m, x.n), 0), 10);
  set('comeback', d.some((x, i) => i > 0 && x.no - d[i - 1].no > 14));

  const logged = new Map(d.map(x => [x.no, x]));
  // Weekends with both days logged, in a row.
  const weekends = [...new Set(d.filter(x => weekday(x.no) === 6 && logged.has(x.no + 1)).map(x => weekNo(x.no)))].sort((p, q) => p - q);
  count('weekend_logger', longestRun(weekends, w => w, () => true), 4);

  // No-spend days: no expense that day, inside a Monday-week logged on 4+ days, between the first and last record.
  const daysPerWeek = new Map<number, number>();
  for (const x of d) daysPerWeek.set(weekNo(x.no), (daysPerWeek.get(weekNo(x.no)) ?? 0) + 1);
  const firstNo = d[0]?.no ?? 0;
  const lastNo = d[d.length - 1]?.no ?? -1;
  const noSpend = new Set<number>();
  for (let k = firstNo; k <= Math.min(lastNo, todayNo - 1); k++) {
    if ((logged.get(k)?.ex ?? 0) === 0 && (daysPerWeek.get(weekNo(k)) ?? 0) >= 4) noSpend.add(k);
  }
  set('no_spend_day', noSpend.size > 0);
  set('no_spend_weekend', [...noSpend].some(k => weekday(k) === 6 && noSpend.has(k + 1)));
  let quietRun = 0;
  let quietBest = 0;
  for (let k = firstNo; k <= lastNo; k++) {
    quietRun = (logged.get(k)?.ex ?? 0) === 0 ? quietRun + 1 : 0;
    // Needs records on both sides, so it can't be a stretch of simply not using the app.
    if (quietRun >= 7 && k < lastNo) quietBest = Math.max(quietBest, quietRun);
  }
  set('no_spend_week', quietBest >= 7);
  const quietPerMonth = new Map<string, number>();
  for (const k of noSpend) {
    const ym = new Date(k * 86_400_000).toISOString().slice(0, 7);
    quietPerMonth.set(ym, (quietPerMonth.get(ym) ?? 0) + 1);
  }
  count('no_spend_5', Math.max(0, ...quietPerMonth.values()), 5);

  // Every record in a 7-day stretch has a note (10+ records).
  let notedWeek = false;
  for (const end of d) {
    let records = 0;
    let all = true;
    for (let k = end.no - 6; k <= end.no && all; k++) {
      const x = logged.get(k);
      if (x) {
        records += x.n;
        all = x.noted === x.n;
      }
    }
    if (all && records >= 10) {
      notedWeek = true;
      break;
    }
  }
  set('notes_week', notedWeek);

  // ----- months (only finished months count for month-end goals) -----
  const byCat = new Map<string, Map<number, number>>();
  for (const c of catMonths) {
    if (c.type !== 'EXPENSE') continue;
    if (!byCat.has(c.ym)) byCat.set(c.ym, new Map());
    byCat.get(c.ym)!.set(c.cat, c.total);
  }
  const m = months.map(x => ({ ...x, no: ymNo(x.ym), rate: x.inc > 0 ? (x.inc - x.exp) / x.inc : -Infinity }));
  const done = m.filter(x => x.ym < thisYm);
  const green = (x: (typeof m)[number]) => x.inc > x.exp && x.inc > 0;
  const bestRate = Math.max(-Infinity, ...done.map(x => x.rate));
  set('green_month', done.some(green));
  for (const p of [10, 20, 30, 50, 70]) set(`save_${p}`, bestRate >= p / 100);
  const greenRun = longestRun(done, x => x.no, green);
  count('green_3', greenRun, 3);
  count('green_6', greenRun, 6);
  count('green_12', greenRun, 12);
  // Rising: each month beats the month before it.
  const rise = (f: (x: (typeof m)[number]) => number) =>
    Math.max(0, longestRun(done, x => x.no, (x, prev) => !!prev && f(x) > f(prev)));
  count('rate_up_3', rise(x => x.rate), 3);
  count('income_up_3', rise(x => x.inc), 3);
  const fall = longestRun(done, x => x.no, (x, prev) => !!prev && prev.exp > 0 && x.exp > 0 && x.exp < prev.exp);
  count('spend_less_3', fall, 3);

  const pairs = done.map((x, i) => ({ x, prev: i > 0 && done[i - 1].no === x.no - 1 ? done[i - 1] : undefined })).filter(p => p.prev);
  const catOf = (ym: string, id: number) => byCat.get(ym)?.get(id) ?? 0;
  set('spend_less', pairs.some(({ x, prev }) => x.exp > 0 && x.exp < prev!.exp));
  set('spend_less_20', pairs.some(({ x, prev }) => x.exp > 0 && x.exp <= prev!.exp * 0.8));
  set('food_down', pairs.some(({ x, prev }) => catOf(prev!.ym, CAT.food) > 0 && catOf(x.ym, CAT.food) <= catOf(prev!.ym, CAT.food) * 0.75));
  set(
    'transport_down',
    pairs.some(({ x, prev }) => catOf(prev!.ym, CAT.transport) > 0 && catOf(x.ym, CAT.transport) <= catOf(prev!.ym, CAT.transport) * 0.75),
  );
  set('fun_budget', done.some(x => catOf(x.ym, CAT.fun) > 0 && catOf(x.ym, CAT.fun) < x.exp * 0.05));
  set('low_other', done.some(x => x.nEx >= 20 && catOf(x.ym, CAT.otherEx) < x.exp * 0.05));
  set(
    'balanced',
    done.some(x => {
      const totals = [...(byCat.get(x.ym)?.values() ?? [])];
      return totals.length >= 4 && Math.max(...totals) <= x.exp * 0.4;
    }),
  );
  set(
    'daily_avg_200',
    done.some(x => x.exp > 0 && x.days >= 15 && x.exp / daysInMonth(+x.ym.slice(0, 4), +x.ym.slice(5, 7)) < 200 * THB),
  );
  set('full_month', done.some(x => x.days === daysInMonth(+x.ym.slice(0, 4), +x.ym.slice(5, 7))));
  count('busy_month', Math.max(0, ...m.map(x => x.n)), 100);
  set('paper_trail', m.some(x => x.big >= 3 && x.bigShot === x.big));
  count('streams_3', Math.max(0, ...m.map(x => x.incCats)), 3);
  count('freelance_6', new Set(catMonths.filter(c => c.cat === CAT.freelance).map(c => c.ym)).size, 6);
  set('income_100k', m.some(x => x.inc >= 100_000 * THB));

  const years = new Map<string, { months: number; inc: number; exp: number }>();
  for (const x of m) {
    const y = years.get(x.ym.slice(0, 4)) ?? { months: 0, inc: 0, exp: 0 };
    years.set(x.ym.slice(0, 4), { months: y.months + 1, inc: y.inc + x.inc, exp: y.exp + x.exp });
  }
  count('full_year', Math.max(0, ...[...years.values()].map(y => y.months)), 12);
  set('green_year', [...years.entries()].some(([y, v]) => y < today.slice(0, 4) && v.inc > v.exp));

  // ----- categories -----
  const used = new Set(cats.filter(c => c.used).map(c => c.id));
  set('payday', used.has(CAT.salary));
  set('bonus', used.has(CAT.bonus));
  set('side_hustle', used.has(CAT.freelance));
  set('gifted', used.has(CAT.gift));
  count('all_expense_cats', DEFAULT_EXPENSE.filter(id => used.has(id)).length, DEFAULT_EXPENSE.length);
  count('all_income_cats', DEFAULT_INCOME.filter(id => used.has(id)).length, DEFAULT_INCOME.length);
  const custom = cats.filter(c => c.id > 12).length;
  set('first_category', custom > 0);
  count('custom_5', custom, 5);
  set('archive_cat', cats.some(c => c.archived));
  count('cats_20', cats.filter(c => !c.archived).length, 20);

  // ----- sync -----
  const connected = !!settings.sheetUrl;
  const synced = connected ? Math.max(0, n - (pending?.n ?? 0)) : 0;
  set('sheets_connected', connected);
  set('first_sync', connected && !!settings.lastSync);
  count('synced_100', synced, 100);
  set('synced_1000', connected && synced >= 1000 && (pending?.n ?? 0) === 0, synced);

  // ----- in-app events -----
  const has = (e: string) => (events[e]?.length ?? 0) > 0;
  set('first_edit', has('edit'));
  set('first_delete', has('delete'));
  set('language_switch', has('lang'));
  set('first_search', has('search'));
  count('explorer', TAB_NAMES.filter(x => events.tab?.includes(x)).length, TAB_NAMES.length);
  set('view_receipt', has('viewReceipt'));
  count('stats_10', events.statsDay?.length ?? 0, 10);
  set('yearly_view', has('yearly'));
  set('time_travel', has('timeTravel'));
  set('filter_pro', has('filterPro'));
  set('decorator', has('decorator'));
  set('reorder_cats', has('reorder'));
  const weeks = [...new Set((events.syncWeek ?? []).map(Number))].sort((p, q) => p - q);
  count('sync_weekly', longestRun(weeks, w => w, () => true), 12);

  // ----- anything not set above stays locked -----
  for (const def of ACHIEVEMENTS) if (!r[def.id]) set(def.id, false);
  set('collector', ACHIEVEMENTS.every(def => def.id === 'collector' || r[def.id].done));
  return r;
}
