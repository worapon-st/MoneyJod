import { useEffect, useState } from 'react';
import { store, subscribe, Category, TxType } from '../db';

/**
 * Runs an async query; re-runs when deps change or after any write (change bus).
 * `data` is undefined until the first result; previous data stays visible while refetching.
 */
export function useStoreQuery<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => subscribe(() => setVersion(v => v + 1)), []);

  useEffect(() => {
    let alive = true;
    fn().then(
      r => {
        if (alive) {
          setData(r);
          setError(null);
        }
      },
      e => alive && setError(String(e?.message ?? e)),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  return { data, error, loading: data === undefined && !error };
}

export function useCategories() {
  const q = useStoreQuery(() => store.categories(), []);
  const all: Category[] = q.data ?? [];
  const active = (type: TxType) => all.filter(c => c.type === type && !c.archived);
  return { ...q, all, active };
}

/** Month/year cursor shared by Status and Stats screens. */
export function usePeriod() {
  const now = new Date();
  const [scope, setScope] = useState<'month' | 'year'>('month');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const shift = (d: number) => {
    if (scope === 'year') return setYear(y => y + d);
    let m = month + d;
    let y = year;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setMonth(m);
    setYear(y);
  };
  return { scope, setScope, year, month, setMonth, shift };
}
