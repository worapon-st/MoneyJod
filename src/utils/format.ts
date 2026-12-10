const thb = new Intl.NumberFormat('th-TH', {
  style: 'currency',
  currency: 'THB',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format satang as Thai Baht, e.g. 123456 -> "฿1,234.56". */
export function formatTHB(satang: number, opts: { sign?: boolean } = {}): string {
  const s = thb.format(Math.abs(satang) / 100);
  if (satang < 0) {
    return '-' + s;
  }
  return opts.sign && satang > 0 ? '+' + s : s;
}

/** Compact label for chart axes, e.g. 1250000 satang -> "12.5K". */
export function compactTHB(satang: number): string {
  const b = satang / 100;
  const a = Math.abs(b);
  if (a >= 1_000_000) {
    return +(b / 1_000_000).toFixed(1) + 'M';
  }
  if (a >= 1_000) {
    return +(b / 1_000).toFixed(1) + 'K';
  }
  return String(Math.round(b));
}

/** Parse user-typed baht ("1,234.5") into satang; NaN when invalid. */
export function parseBahtToSatang(text: string): number {
  const clean = text.replace(/,/g, '').trim();
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) {
    return NaN;
  }
  const [whole, frac = ''] = clean.split('.');
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'));
}

export function satangToInput(satang: number): string {
  const whole = Math.floor(satang / 100);
  const frac = satang % 100;
  return frac ? whole + '.' + String(frac).padStart(2, '0') : String(whole);
}

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): string {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

export function fromISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** "2026-11-10" -> "Tue, 10 Nov 2026" */
export function formatDate(s: string): string {
  const d = fromISODate(s);
  return WEEKDAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
}

/** "2026-11-10" -> "Tue" */
export function weekdayShort(s: string): string {
  return WEEKDAYS[fromISODate(s).getDay()];
}

export function formatPct(n: number | null, digits = 1): string {
  return n == null || !isFinite(n) ? '—' : n.toFixed(digits) + '%';
}
