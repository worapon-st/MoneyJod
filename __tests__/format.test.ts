import {
  compactTHB,
  formatDate,
  formatPct,
  formatTHB,
  fromISODate,
  parseBahtToSatang,
  satangToInput,
  toISODate,
} from '../src/utils/format';

test('parseBahtToSatang', () => {
  expect(parseBahtToSatang('1,234.5')).toBe(123450);
  expect(parseBahtToSatang('0.05')).toBe(5);
  expect(parseBahtToSatang('100')).toBe(10000);
  expect(parseBahtToSatang('1.234')).toBeNaN();
  expect(parseBahtToSatang('abc')).toBeNaN();
  expect(parseBahtToSatang('')).toBeNaN();
});

test('satangToInput round-trips', () => {
  for (const v of [0, 5, 100, 123450, 999999]) {
    expect(parseBahtToSatang(satangToInput(v))).toBe(v);
  }
});

test('formatTHB', () => {
  expect(formatTHB(123456)).toContain('1,234.56');
  expect(formatTHB(-500).startsWith('-')).toBe(true);
  expect(formatTHB(500, { sign: true }).startsWith('+')).toBe(true);
});

test('compactTHB', () => {
  expect(compactTHB(1250000)).toBe('12.5K');
  expect(compactTHB(250000000)).toBe('2.5M');
  expect(compactTHB(9900)).toBe('99');
});

test('dates', () => {
  expect(toISODate(fromISODate('2026-11-10'))).toBe('2026-11-10');
  expect(formatDate('2026-11-10')).toBe('Tue, 10 Nov 2026');
  expect(formatPct(null)).toBe('—');
  expect(formatPct(12.345)).toBe('12.3%');
});
