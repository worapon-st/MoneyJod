// Pure helpers (no I/O). Ported from v1 StatsCalculator.kt.
import type { CategoryTotal, Point, Scope, Stats, Summary, Totals } from './types';

export const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function daysInMonth(y: number, m: number): number {
  if (m === 2) return isLeap(y) ? 29 : 28;
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}

const p2 = (n: number) => String(n).padStart(2, '0');
export const ymd = (y: number, m: number, d: number) => `${String(y).padStart(4, '0')}-${p2(m)}-${p2(d)}`;
export const monthStart = (y: number, m: number) => ymd(y, m, 1);
export const monthEnd = (y: number, m: number) => ymd(y, m, daysInMonth(y, m));

export const parts = (date: string) => ({
  y: Number(date.slice(0, 4)),
  m: Number(date.slice(5, 7)),
  d: Number(date.slice(8, 10)),
});

export const prevMonth = (y: number, m: number) => (m === 1 ? { y: y - 1, m: 12 } : { y, m: m - 1 });
export const nextMonth = (y: number, m: number) => (m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 });

export function minusDays(date: string, n: number): string {
  let { y, m, d } = parts(date);
  for (let i = 0; i < n; i++) {
    d -= 1;
    if (d === 0) {
      ({ y, m } = prevMonth(y, m));
      d = daysInMonth(y, m);
    }
  }
  return ymd(y, m, d);
}

export function todayISO(now = new Date()): string {
  return ymd(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export const makeTotals = (income: number, expense: number): Totals => ({
  income,
  expense,
  balance: income - expense,
});

/** Fill missing keys (days 1..n or months 1..12) with zeros. */
export function fillSeries(rows: Point[], length: number): Point[] {
  const byKey = new Map(rows.map(r => [r.key, r]));
  return Array.from({ length }, (_, i) => byKey.get(i + 1) ?? { key: i + 1, income: 0, expense: 0 });
}

export function withPercent(rows: Omit<CategoryTotal, 'percent'>[]): CategoryTotal[] {
  const total = rows.reduce((n, r) => n + r.amount, 0);
  return rows
    .map(r => ({ ...r, percent: total ? (r.amount * 100) / total : 0 }))
    .sort((a, b) => b.amount - a.amount);
}

/** How many days (month scope) or months (year scope) of the period have elapsed. */
export function elapsedUnits(scope: Scope, y: number, m: number, today: string): number {
  const t = parts(today);
  if (scope === 'year') {
    if (t.y === y) return t.m;
    return t.y < y ? 1 : 12;
  }
  if (t.y === y && t.m === m) return t.d;
  return today < monthStart(y, m) ? 1 : daysInMonth(y, m);
}

export function computeStats(summary: Summary, previousTotals: Totals, today: string): Stats {
  const { scope, year, month, totals, series } = summary;
  const units = Math.max(1, elapsedUnits(scope, year, month, today));
  let running = 0;
  const balanceSeries = series.slice(0, units).map(p => {
    running += p.income - p.expense;
    return { key: p.key, value: running };
  });
  const biggest = series.filter(p => p.expense > 0).reduce<Point | null>(
    (best, p) => (!best || p.expense > best.expense ? p : best),
    null,
  );
  return {
    scope,
    summary,
    previousTotals,
    savingsRate: totals.income > 0 ? (totals.balance * 100) / totals.income : null,
    avgIncome: Math.floor(totals.income / units),
    avgExpense: Math.floor(totals.expense / units),
    expenseChangePct:
      previousTotals.expense > 0 ? ((totals.expense - previousTotals.expense) * 100) / previousTotals.expense : null,
    topExpenseCategory: summary.expenseByCategory[0] ?? null,
    biggestExpenseKey: biggest?.key ?? null,
    balanceSeries,
  };
}
