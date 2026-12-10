import { migrate } from '../src/db/schema';
import { createRepo, Repo } from '../src/db/repo';
import { memoryDb } from '../test-utils/nodeDb';

let repo: Repo;
let food: number;

const add = (baht: number, date = '2026-11-01', note = '') =>
  repo.addTransaction({ type: 'EXPENSE', amount: baht * 100, categoryId: food, note, date, attachment: null });

beforeEach(async () => {
  const db = memoryDb();
  await migrate(db);
  repo = createRepo(db);
  food = (await repo.categories()).find(c => c.nameEn === 'Food')!.id;
});

test('add / edit / delete are queued, latest op wins', async () => {
  const a = await add(100);
  const b = await add(200, '2026-11-02', 'lunch');
  await repo.updateTransaction(a, { type: 'EXPENSE', amount: 15000, categoryId: food, note: '', date: '2026-11-01', attachment: 'file:///x.jpg' });
  await repo.deleteTransaction(b);

  const batch = await repo.syncBatch();
  expect(batch.rows).toEqual([
    { id: a, date: '2026-11-01', type: 'EXPENSE', category: 'อาหาร / Food', amount: 15000, note: '', hasImage: true },
  ]);
  expect(batch.deletes).toEqual([b]);
  expect(await repo.syncPendingCount()).toBe(2);

  await repo.syncAck(batch.entries);
  expect(await repo.syncPendingCount()).toBe(0);
});

test('a record changed while pushing stays queued', async () => {
  const a = await add(100);
  const batch = await repo.syncBatch();
  await repo.updateTransaction(a, { type: 'EXPENSE', amount: 999, categoryId: food, note: 'edited', date: '2026-11-01', attachment: null });
  await repo.syncAck(batch.entries);
  const again = await repo.syncBatch();
  expect(again.rows.map(r => r.note)).toEqual(['edited']);
});

test('renaming a category re-queues its records', async () => {
  const a = await add(100);
  await repo.syncAck((await repo.syncBatch()).entries);
  await repo.updateCategory({ id: food, name: 'Eating out', icon: 'food', color: '#000' });
  const batch = await repo.syncBatch();
  expect(batch.rows).toEqual([expect.objectContaining({ id: a, category: 'Eating out' })]);
});

test('full resync covers everything queued so far; clearAll asks for a rebuild', async () => {
  await add(1);
  await add(2);
  const all = await repo.syncAll();
  expect(all.rows).toHaveLength(2);
  await add(3); // after the snapshot
  await repo.syncAckUpTo(all.seq);
  expect(await repo.syncPendingCount()).toBe(1);

  await repo.clearAll();
  expect(await repo.syncPendingCount()).toBe(0);
  expect(await repo.getSetting('sheetNeedsFull')).toBe('1');
});
