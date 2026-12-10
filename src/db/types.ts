/** Amounts are satang (1 THB = 100). Dates are 'YYYY-MM-DD'. */
export type TxType = 'INCOME' | 'EXPENSE';
export type Scope = 'month' | 'year';

/** Minimal async DB surface (matches expo-sqlite) so repo can be tested on Node. */
export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: any[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(sql: string, params?: any[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params?: any[]): Promise<T | null>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

export interface Category {
  id: number;
  nameTh: string;
  nameEn: string;
  type: TxType;
  icon: string;
  color: string;
  sortOrder: number;
  archived: boolean;
}

export interface Transaction {
  id: number;
  type: TxType;
  amount: number;
  categoryId: number;
  note: string;
  date: string;
  attachment: string | null;
  createdAt: number;
  // joined category display info
  catTh: string;
  catEn: string;
  catIcon: string;
  catColor: string;
}

export interface TransactionInput {
  type: TxType;
  amount: number;
  categoryId: number;
  note: string;
  date: string;
  attachment: string | null;
}

export interface Totals {
  income: number;
  expense: number;
  balance: number;
}

export interface CategoryTotal {
  categoryId: number;
  nameTh: string;
  nameEn: string;
  icon: string;
  color: string;
  amount: number;
  percent: number;
}

export interface Point {
  /** day (1-31) for month series, month (1-12) for year series */
  key: number;
  income: number;
  expense: number;
}

export interface Summary {
  scope: Scope;
  year: number;
  month: number;
  totals: Totals;
  count: number;
  series: Point[];
  incomeByCategory: CategoryTotal[];
  expenseByCategory: CategoryTotal[];
}

export interface Stats {
  scope: Scope;
  summary: Summary;
  previousTotals: Totals;
  savingsRate: number | null;
  avgIncome: number;
  avgExpense: number;
  expenseChangePct: number | null;
  topExpenseCategory: CategoryTotal | null;
  biggestExpenseKey: number | null;
  balanceSeries: { key: number; value: number }[];
}

export interface HomeData {
  today: string;
  year: number;
  month: number;
  totals: Totals;
  avgDailyExpense: number;
  projectedExpense: number;
  last7Days: { date: string; income: number; expense: number }[];
  recent: Transaction[];
}

export interface TxFilter {
  from?: string;
  to?: string;
  type?: TxType;
  categoryId?: number;
  search?: string;
  limit?: number;
}
