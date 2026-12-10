import type { Db, TxType } from './types';

export const DB_VERSION = 2;

export const DEFAULT_CATEGORIES: [string, string, TxType, string, string][] = [
  // [th, en, type, icon, color]
  ['เงินเดือน', 'Salary', 'INCOME', 'briefcase-outline', '#22C55E'],
  ['โบนัส', 'Bonus', 'INCOME', 'gift-outline', '#3B82F6'],
  ['ฟรีแลนซ์', 'Freelance', 'INCOME', 'laptop', '#8B5CF6'],
  ['ของขวัญ', 'Gift', 'INCOME', 'hand-heart-outline', '#F59E0B'],
  ['อื่นๆ', 'Other', 'INCOME', 'dots-horizontal-circle-outline', '#6B7280'],
  ['อาหาร', 'Food', 'EXPENSE', 'food-outline', '#EF4444'],
  ['เดินทาง', 'Transport', 'EXPENSE', 'bus', '#3B82F6'],
  ['ช้อปปิ้ง', 'Shopping', 'EXPENSE', 'shopping-outline', '#A855F7'],
  ['บิล/ค่าน้ำไฟ', 'Bills', 'EXPENSE', 'receipt-text-outline', '#F59E0B'],
  ['สุขภาพ', 'Health', 'EXPENSE', 'medical-bag', '#14B8A6'],
  ['บันเทิง', 'Entertainment', 'EXPENSE', 'movie-open-outline', '#EC4899'],
  ['อื่นๆ', 'Other', 'EXPENSE', 'dots-horizontal-circle-outline', '#6B7280'],
];

const V1 = `
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_th TEXT NOT NULL,
  name_en TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('INCOME','EXPENSE')),
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK (type IN ('INCOME','EXPENSE')),
  amount INTEGER NOT NULL CHECK (amount > 0),
  category_id INTEGER NOT NULL REFERENCES categories(id),
  note TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL,
  attachment_uri TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_tx_type_date ON transactions(type, date);
CREATE INDEX IF NOT EXISTS idx_tx_category ON transactions(category_id);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

// v2: records waiting to be pushed to Google Sheets (one row per record, latest op wins).
const V2 = `
CREATE TABLE IF NOT EXISTS sync_queue (
  tx_id INTEGER PRIMARY KEY,
  op TEXT NOT NULL CHECK (op IN ('upsert','delete')),
  seq INTEGER NOT NULL
);
`;

export async function seedCategories(db: Db) {
  let i = 0;
  for (const [th, en, type, icon, color] of DEFAULT_CATEGORIES) {
    await db.runAsync(
      'INSERT INTO categories (name_th, name_en, type, icon, color, sort_order) VALUES (?,?,?,?,?,?)',
      [th, en, type, icon, color, i++],
    );
  }
}

/** Creates/migrates the schema using PRAGMA user_version. */
export async function migrate(db: Db) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= DB_VERSION) return;
  await db.withTransactionAsync(async () => {
    if (version < 1) {
      await db.execAsync(V1);
      await seedCategories(db);
    }
    if (version < 2) await db.execAsync(V2);
    await db.execAsync(`PRAGMA user_version = ${DB_VERSION}`);
  });
}
