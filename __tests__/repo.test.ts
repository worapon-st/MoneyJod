import { migrate } from '../src/db/schema';
import { createRepo, Repo } from '../src/db/repo';
import { minusDays } from '../src/db/stats';
import { memoryDb } from '../test-utils/nodeDb';

let repo: Repo;
let ids: Record<string, number>;

const add = (type: 'INCOME' | 'EXPENSE', baht: number, cat: string, date: string, note = '') =>
  repo.addTransaction({ type, amount: baht * 100, categoryId: ids[cat], note, date, attachment: null });

beforeEach(async () => {
  const db = memoryDb();
  await migrate(db);
  await migrate(db); // idempotent
  repo = createRepo(db);
  const cats = await repo.categories();
  ids = {
    salary: cats.find(c => c.nameEn === 'Salary')!.id,
    food: cats.find(c => c.nameEn === 'Food')!.id,
    bills: cats.find(c => c.nameEn === 'Bills')!.id,
  };
  await add('INCOME', 30000, 'salary', '2026-10-01');
  await add('EXPENSE', 200, 'food', '2026-10-02');
  await add('EXPENSE', 800, 'bills', '2026-10-02');
  await add('INCOME', 30000, 'salary', '2026-11-01');
  await add('EXPENSE', 500, 'food', '2026-11-05', 'lunch with team');
  await add('EXPENSE', 1500, 'food', '2026-11-09');
  await add('EXPENSE', 999, 'food', '2025-11-09');
});

test('seeds 12 default categories', async () => {
  expect(await repo.categories()).toHaveLength(12);
});

test('month summary aggregates in SQL', async () => {
  const s = await repo.summary('month', 2026, 11);
  expect(s.totals).toEqual({ income: 3_000_000, expense: 200_000, balance: 2_800_000 });
  expect(s.count).toBe(3);
  expect(s.series).toHaveLength(30);
  expect(s.series[8]).toEqual({ key: 9, income: 0, expense: 150_000 });
  expect(s.expenseByCategory).toHaveLength(1);
  expect(s.expenseByCategory[0].percent).toBe(100);
});

test('empty month', async () => {
  const s = await repo.summary('month', 2026, 2);
  expect(s.totals.balance).toBe(0);
  expect(s.series).toHaveLength(28);
  expect(s.expenseByCategory).toEqual([]);
});

test('year summary groups by month and sorts categories', async () => {
  const s = await repo.summary('year', 2026, 1);
  expect(s.series).toHaveLength(12);
  expect(s.series[9].expense).toBe(100_000);
  expect(s.totals.income).toBe(6_000_000);
  expect(s.expenseByCategory.map(c => c.nameEn)).toEqual(['Food', 'Bills']);
  expect(s.expenseByCategory.reduce((n, c) => n + c.percent, 0)).toBeCloseTo(100);
});

test('month stats', async () => {
  const st = await repo.stats('month', 2026, 11, '2026-11-10');
  expect(st.savingsRate).toBeCloseTo((2_800_000 * 100) / 3_000_000);
  expect(st.expenseChangePct).toBeCloseTo(100); // 1000 -> 2000 baht
  expect(st.avgExpense).toBe(20_000); // 2000 baht / 10 days
  expect(st.biggestExpenseKey).toBe(9);
  expect(st.balanceSeries).toHaveLength(10);
  expect(st.topExpenseCategory?.nameEn).toBe('Food');
});

test('year stats with no income', async () => {
  await repo.clearAll();
  const cats = await repo.categories();
  const food = cats.find(c => c.nameEn === 'Food')!.id;
  await repo.addTransaction({ type: 'EXPENSE', amount: 1000, categoryId: food, note: '', date: '2026-03-01', attachment: null });
  const st = await repo.stats('year', 2026, 3, '2026-11-10');
  expect(st.savingsRate).toBeNull();
  expect(st.expenseChangePct).toBeNull();
  expect(st.biggestExpenseKey).toBe(3);
  expect(st.balanceSeries).toHaveLength(11);
});

test('home: last 7 days crosses month boundary', async () => {
  const h = await repo.home('2026-11-03');
  expect(h.last7Days.map(d => d.date)).toEqual(
    Array.from({ length: 7 }, (_, i) => minusDays('2026-11-03', 6 - i)),
  );
  expect(h.last7Days[0].date).toBe('2026-10-28');
  expect(h.last7Days[4].income).toBe(3_000_000);
  expect(h.recent).toHaveLength(5);
  expect(h.recent[0].date).toBe('2026-11-09');
  expect(h.avgDailyExpense).toBe(0); // nothing spent Nov 1-3
});

test('history filters', async () => {
  expect(await repo.transactions({ search: 'team' })).toHaveLength(1);
  expect(await repo.transactions({ type: 'INCOME' })).toHaveLength(2);
  expect(await repo.transactions({ from: '2026-11-01', to: '2026-11-30' })).toHaveLength(3);
  expect(await repo.transactions({ categoryId: ids.bills })).toHaveLength(1);
  const [first] = await repo.transactions({ limit: 1 });
  expect(first.catEn).toBe('Food');
});

test('removing a used category archives it; unused is deleted', async () => {
  expect(await repo.removeCategory(ids.bills)).toBe('archived');
  const s = await repo.summary('month', 2026, 10);
  expect(s.expenseByCategory.find(c => c.nameEn === 'Bills')?.amount).toBe(80_000);
  const id = await repo.addCategory({ name: ' Coffee ', type: 'EXPENSE', icon: 'coffee-outline', color: '#000' });
  expect(await repo.removeCategory(id)).toBe('deleted');
  await repo.restoreCategory(ids.bills);
  expect((await repo.categories()).find(c => c.id === ids.bills)?.archived).toBe(false);
});

test('reorder and update category', async () => {
  const exp = (await repo.categories()).filter(c => c.type === 'EXPENSE');
  await repo.reorderCategories(exp.map(c => c.id).reverse());
  const after = (await repo.categories()).filter(c => c.type === 'EXPENSE');
  expect(after[0].id).toBe(exp[exp.length - 1].id);
  await repo.updateCategory({ id: ids.food, name: 'Eat', icon: 'pizza', color: '#111' });
  const tx = (await repo.transactions({ categoryId: ids.food }))[0];
  expect([tx.catTh, tx.catEn, tx.catIcon]).toEqual(['Eat', 'Eat', 'pizza']);
});

test('settings upsert and seed demo', async () => {
  await repo.setSetting('lang', 'en');
  await repo.setSetting('lang', 'th');
  expect(await repo.getSetting('lang')).toBe('th');
  await repo.seedDemo(200, '2026-11-10');
  expect((await repo.transactions({})).length).toBe(207);
});
