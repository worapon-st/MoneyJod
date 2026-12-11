import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { store } from '../db';
import { fromISODate } from '../utils/format';
import { track } from '../achievements/events';
import { en } from './en';
import { th, Dict } from './th';

export type Lang = 'th' | 'en';

const MONTHS: Record<Lang, { short: string[]; long: string[] }> = {
  th: {
    short: ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'],
    long: ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'],
  },
  en: {
    short: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    long: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  },
};
const WEEKDAYS: Record<Lang, string[]> = {
  th: ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

export function makeI18n(lang: Lang) {
  const dict: Dict = lang === 'th' ? th : en;
  const m = MONTHS[lang];
  /** Thai shows Buddhist-era years (พ.ศ.). */
  const yearOf = (y: number) => (lang === 'th' ? y + 543 : y);
  return {
    lang,
    t: (k: keyof Dict, vars?: Record<string, string | number>) => {
      let s: string = dict[k];
      if (vars) for (const [key, v] of Object.entries(vars)) s = s.replace(`{${key}}`, String(v));
      return s;
    },
    year: yearOf,
    monthShort: (mo: number) => m.short[mo - 1],
    monthLong: (mo: number) => m.long[mo - 1],
    monthYear: (y: number, mo: number) => `${m.long[mo - 1]} ${yearOf(y)}`,
    /** "10 พ.ย. 69" / "10 Nov 2026" */
    date: (iso: string) => {
      const d = fromISODate(iso);
      const y = yearOf(d.getFullYear());
      return `${d.getDate()} ${m.short[d.getMonth()]} ${lang === 'th' ? String(y).slice(2) : y}`;
    },
    /** "อ. 10 พ.ย. 2569" / "Tue, 10 Nov 2026" */
    longDate: (iso: string) => {
      const d = fromISODate(iso);
      const wd = WEEKDAYS[lang][d.getDay()];
      return `${wd}${lang === 'en' ? ',' : ''} ${d.getDate()} ${m.short[d.getMonth()]} ${yearOf(d.getFullYear())}`;
    },
    weekday: (iso: string) => WEEKDAYS[lang][fromISODate(iso).getDay()],
    cat: (c: { nameTh?: string; nameEn?: string; catTh?: string; catEn?: string }) =>
      (lang === 'th' ? c.nameTh ?? c.catTh : c.nameEn ?? c.catEn) ?? '',
  };
}

export type I18n = ReturnType<typeof makeI18n> & { setLang: (l: Lang) => void };

const Ctx = createContext<I18n>({ ...makeI18n('th'), setLang: () => {} });

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('th');
  useEffect(() => {
    store.getSetting('lang').then(v => {
      if (v === 'th' || v === 'en') setLangState(v);
    });
  }, []);
  const setLang = (l: Lang) => {
    setLangState(l);
    store.setSetting('lang', l);
    track('lang');
  };
  const value = useMemo(() => ({ ...makeI18n(lang), setLang }), [lang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
