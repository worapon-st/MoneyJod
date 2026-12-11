// One-way push of records to the user's Google Sheet through their Apps Script web app.
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { store, subscribe } from '../db';
import { track, weekOf } from '../achievements/events';

const KEY_URL = 'sheetUrl';
const KEY_LAST = 'sheetLastSync';
const KEY_FULL = 'sheetNeedsFull';
const CHUNK = 300;

export interface SyncState {
  url: string | null;
  running: boolean;
  lastSync: number | null;
  pending: number;
  error: string | null;
}

let state: SyncState = { url: null, running: false, lastSync: null, pending: 0, error: null };
const listeners = new Set<() => void>();
const set = (patch: Partial<SyncState>) => {
  state = { ...state, ...patch };
  listeners.forEach(l => l());
};

export function useSync(): SyncState {
  return useSyncExternalStore(
    l => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export const isSheetUrl = (u: string) => /^https:\/\/script\.google(usercontent)?\.com\/.+\/exec(\?.*)?$/.test(u.trim());

async function call(url: string, body?: object): Promise<any> {
  // text/plain keeps it a "simple" request (no CORS preflight on web); Apps Script redirects once, fetch follows.
  const res = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) } : undefined);
  const text = await res.text();
  let json: any;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(res.ok ? 'notScript' : `HTTP ${res.status}`);
  }
  if (!json.ok) throw new Error(json.error || 'scriptError');
  return json;
}

/** Checks the URL answers like our script (also creates the Records/Summary tabs). */
export async function testUrl(url: string) {
  const r = await call(url.trim());
  if (r.app !== 'moneyjod-sheet') throw new Error('notScript');
}

let running: Promise<void> | null = null;
let again = false;

async function run(full: boolean) {
  const url = state.url;
  if (!url) return;
  set({ running: true, error: null });
  try {
    if (full || (await store.getSetting(KEY_FULL)) === '1') {
      const { rows, seq } = await store.sync.all();
      for (let i = 0; i === 0 || i < rows.length; i += CHUNK) {
        await call(url, { full: i === 0, rows: rows.slice(i, i + CHUNK) });
      }
      await store.sync.ackUpTo(seq);
      await store.setSetting(KEY_FULL, '0');
    }
    for (;;) {
      const b = await store.sync.batch();
      if (!b.entries.length) break;
      await call(url, { rows: b.rows, deletes: b.deletes });
      await store.sync.ack(b.entries);
    }
    const now = Date.now();
    await store.setSetting(KEY_LAST, String(now));
    track('syncWeek', String(weekOf(now)));
    set({ lastSync: now });
  } catch (e: any) {
    set({ error: String(e?.message ?? e) }); // offline etc.: stays queued, retried on next change / app open
  } finally {
    set({ running: false, pending: await store.sync.pending() });
  }
}

/** Push now. Concurrent calls collapse into one follow-up run. */
export function syncNow(full = false): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = run(full).finally(() => {
    running = null;
    if (again) {
      again = false;
      syncNow();
    }
  });
  return running;
}

let timer: ReturnType<typeof setTimeout> | undefined;
function schedule() {
  if (!state.url) return;
  clearTimeout(timer);
  timer = setTimeout(() => syncNow(), 1500);
}

export async function setSheetUrl(url: string | null) {
  await store.setSetting(KEY_URL, url?.trim() ?? '');
  set({ url: url?.trim() || null, error: null });
  if (url) await syncNow(true);
}

let started = false;
/** Call once after the DB is ready: syncs after every write and whenever the app comes back to the foreground. */
export async function startAutoSync() {
  if (started) return;
  started = true;
  const [url, last, pending] = await Promise.all([store.getSetting(KEY_URL), store.getSetting(KEY_LAST), store.sync.pending()]);
  set({ url: url || null, lastSync: last ? Number(last) : null, pending });
  subscribe(schedule);
  AppState.addEventListener('change', s => s === 'active' && schedule());
  schedule();
}
