import { daysInMonth, elapsedUnits, fillSeries, minusDays, withPercent } from '../src/db/stats';

test('daysInMonth and leap years', () => {
  expect(daysInMonth(2024, 2)).toBe(29);
  expect(daysInMonth(2026, 2)).toBe(28);
  expect(daysInMonth(1900, 2)).toBe(28);
  expect(daysInMonth(2000, 2)).toBe(29);
  expect(daysInMonth(2026, 11)).toBe(30);
});

test('minusDays', () => {
  expect(minusDays('2024-03-01', 1)).toBe('2024-02-29');
  expect(minusDays('2026-01-01', 1)).toBe('2025-12-31');
  expect(minusDays('2026-11-10', 0)).toBe('2026-11-10');
});

test('elapsedUnits', () => {
  expect(elapsedUnits('month', 2026, 11, '2026-11-10')).toBe(10);
  expect(elapsedUnits('month', 2026, 10, '2026-11-10')).toBe(31);
  expect(elapsedUnits('month', 2026, 12, '2026-11-10')).toBe(1);
  expect(elapsedUnits('year', 2026, 1, '2026-11-10')).toBe(11);
  expect(elapsedUnits('year', 2025, 1, '2026-11-10')).toBe(12);
});

test('fillSeries and withPercent', () => {
  expect(fillSeries([{ key: 2, income: 5, expense: 0 }], 3)).toEqual([
    { key: 1, income: 0, expense: 0 },
    { key: 2, income: 5, expense: 0 },
    { key: 3, income: 0, expense: 0 },
  ]);
  const r = withPercent([
    { categoryId: 1, nameTh: '', nameEn: 'a', icon: '', color: '', amount: 25 },
    { categoryId: 2, nameTh: '', nameEn: 'b', icon: '', color: '', amount: 75 },
  ]);
  expect(r.map(x => [x.nameEn, x.percent])).toEqual([
    ['b', 75],
    ['a', 25],
  ]);
});
