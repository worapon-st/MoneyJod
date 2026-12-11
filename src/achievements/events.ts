// In-app events the database can't tell us (edited a record, switched language, opened a tab…).
// Kept as sets of values in one setting: { name: [values] }. A value is written once, so tracking
// on every focus or render is cheap after the first time.
import { emitChange, store } from '../db';

export type EventLog = Record<string, string[]>;
export type EventName =
  | 'edit'
  | 'delete'
  | 'lang'
  | 'search'
  | 'tab' // value: route name
  | 'viewReceipt'
  | 'statsDay' // value: YYYY-MM-DD
  | 'yearly'
  | 'timeTravel'
  | 'filterPro'
  | 'decorator'
  | 'reorder'
  | 'syncWeek'; // value: week number

const KEY = 'achEvents';
let cache: Promise<EventLog> | null = null;
let queue: Promise<unknown> = Promise.resolve();

export function loadEvents(): Promise<EventLog> {
  if (!cache) {
    cache = store.getSetting(KEY).then(s => {
      try {
        return s ? (JSON.parse(s) as EventLog) : {};
      } catch {
        return {};
      }
    });
  }
  return cache;
}

/** Records that `name` happened (with `value`, for counted ones). Never throws. */
export function track(name: EventName, value = '1') {
  queue = queue
    .then(async () => {
      const log = await loadEvents();
      const vals = (log[name] ??= []);
      if (vals.includes(value)) return;
      vals.push(value);
      await store.setSetting(KEY, JSON.stringify(log));
      emitChange(); // so an open Achievements screen re-checks
    })
    .catch(() => {});
}

/** For clearAll and tests. */
export function resetEventCache() {
  cache = null;
}

/** Monday-based week number of a date, for the weekly sync streak. */
export const weekOf = (ms: number) => Math.floor((Math.floor(ms / 86_400_000) + 3) / 7);
