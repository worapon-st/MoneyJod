import { migrate } from '../src/db/schema';
import { createRepo, Repo } from '../src/db/repo';
import { evaluate } from '../src/achievements/evaluate';
import { ACHIEVEMENTS, TIER_POINTS } from '../src/achievements/defs';
import { memoryDb } from '../test-utils/nodeDb';
import type { Db } from '../src/db/types';

let db: Db;
let repo: Repo;
// Default category ids (seeded first).
const SALARY = 1, FREELANCE = 3, FOOD = 6, TRANSPORT = 7;

const add = (type: 'INCOME' | 'EXPENSE', baht: number, categoryId: number, date: string, note = '', attachment: string | null = null) =>
  repo.addTransaction({ type, amount: baht * 100, categoryId, note, date, attachment }, new Date(`${date}T12:00:00`).getTime());

beforeEach(async () => {
  db = memoryDb();
  await migrate(db);
  repo = createRepo(db);
});

test('definitions: 102 unique ids, the totals in docs', () => {
  expect(ACHIEVEMENTS).toHaveLength(102);
  expect(new Set(ACHIEVEMENTS.map(a => a.id)).size).toBe(102);
  expect(ACHIEVEMENTS.reduce((s, a) => s + TIER_POINTS[a.tier], 0)).toBe(3095);
});

test('empty database: nothing unlocked', async () => {
  const r = await evaluate(db, {}, '2026-12-11');
  expect(Object.values(r).filter(p => p.done)).toHaveLength(0);
  expect(Object.keys(r)).toHaveLength(102);
});

test('first records, streaks, counts and fun ones', async () => {
  await add('INCOME', 30000, SALARY, '2026-11-01');
  for (let d = 2; d <= 8; d++) await add('EXPENSE', 120, FOOD, `2026-11-0${d}`, 'lunch');
  await add('EXPENSE', 999, TRANSPORT, '2026-11-09', '', 'file:///r.jpg');
  const r = await evaluate(db, {}, '2026-12-11');
  expect(r.first_income.done).toBe(true);
  expect(r.first_expense.done).toBe(true);
  expect(r.first_note.done).toBe(true);
  expect(r.first_receipt.done).toBe(true);
  expect(r.payday.done).toBe(true);
  expect(r.lucky_nine.done).toBe(true);
  expect(r.streak_7.done).toBe(true);
  expect(r.streak_14).toEqual({ done: false, value: 9 });
  expect(r.records_10.done).toBe(false);
  expect(r.records_10.value).toBe(9);
  // November is finished and green: 30,000 in, 1,839 out.
  expect(r.green_month.done).toBe(true);
  expect(r.save_70.done).toBe(true);
  expect(r.side_hustle.done).toBe(false);
});

test('the current month does not count for month-end goals', async () => {
  await add('INCOME', 30000, SALARY, '2026-12-01');
  const r = await evaluate(db, {}, '2026-12-11');
  expect(r.green_month.done).toBe(false);
});

test('rising months need consecutive months', async () => {
  await add('INCOME', 1000, FREELANCE, '2026-06-01');
  await add('INCOME', 2000, FREELANCE, '2026-07-01');
  await add('INCOME', 3000, FREELANCE, '2026-08-01');
  await add('INCOME', 4000, FREELANCE, '2026-10-01'); // September skipped
  let r = await evaluate(db, {}, '2026-12-11');
  expect(r.income_up_3).toEqual({ done: false, value: 2 });
  await add('INCOME', 3500, FREELANCE, '2026-09-01');
  r = await evaluate(db, {}, '2026-12-11');
  expect(r.income_up_3.done).toBe(true);
});

test('in-app events unlock the tracked achievements', async () => {
  const none = await evaluate(db, {}, '2026-12-11', {});
  expect(none.first_edit.done).toBe(false);
  const r = await evaluate(db, {}, '2026-12-11', {
    edit: ['1'],
    delete: ['1'],
    lang: ['1'],
    tab: ['Home', 'Statistics', 'Achievements', 'History'],
    statsDay: Array.from({ length: 10 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`),
    syncWeek: ['100', '101', '102', '104'],
  });
  expect(r.first_edit.done).toBe(true);
  expect(r.first_delete.done).toBe(true);
  expect(r.language_switch.done).toBe(true);
  expect(r.explorer).toEqual({ done: false, value: 4 });
  expect(r.stats_10.done).toBe(true);
  expect(r.sync_weekly).toEqual({ done: false, value: 3 }); // week 103 missing
  expect(r.filter_pro.done).toBe(false);
});
