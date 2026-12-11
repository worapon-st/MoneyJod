import * as SQLite from 'expo-sqlite';
import { migrate } from './schema';
import { createRepo, Repo } from './repo';
import { deleteAllImages, deleteImage, importImage, isOwned } from './attachments';
import type { Db, TransactionInput, TxType } from './types';

export * from './types';

let repoPromise: Promise<Repo> | null = null;
let dbRef: Db | null = null;

function repo(): Promise<Repo> {
  if (!repoPromise) {
    repoPromise = (async () => {
      const db = (await SQLite.openDatabaseAsync('moneyjod.db')) as unknown as Db;
      await migrate(db);
      dbRef = db;
      return createRepo(db);
    })();
  }
  return repoPromise;
}

/** The open database, for read-only helpers that live outside the repo (achievements). */
export const database = () => repo().then(() => dbRef!);

// Change bus: screens re-query only after writes.
type Listener = () => void;
const listeners = new Set<Listener>();
export function subscribe(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
const notify = () => listeners.forEach(l => l());
/** Wakes screens to re-query after a change outside the tables (achievement events). */
export const emitChange = notify;

async function write<T>(fn: (r: Repo) => Promise<T>): Promise<T> {
  const r = await fn(await repo());
  notify();
  return r;
}

/** Turn a freshly picked image into a stored one; owned URIs pass through. */
export interface PickedImage {
  uri: string;
  width?: number;
  height?: number;
}
async function resolveImage(img: PickedImage | string | null): Promise<string | null> {
  if (!img) return null;
  if (typeof img === 'string') return img;
  if (isOwned(img.uri)) return img.uri;
  return importImage(img.uri, img.width, img.height);
}

export const store = {
  init: () => repo().then(() => undefined),

  categories: () => repo().then(r => r.categories()),
  addCategory: (c: { name: string; type: TxType; icon: string; color: string }) => write(r => r.addCategory(c)),
  updateCategory: (c: { id: number; name?: string; icon: string; color: string }) => write(r => r.updateCategory(c)),
  removeCategory: (id: number) => write(r => r.removeCategory(id)),
  restoreCategory: (id: number) => write(r => r.restoreCategory(id)),
  reorderCategories: (ids: number[]) => write(r => r.reorderCategories(ids)),

  async saveTransaction(id: number | undefined, input: Omit<TransactionInput, 'attachment'>, image: PickedImage | string | null) {
    const r = await repo();
    const old = id ? await r.getTransaction(id) : null;
    const attachment = await resolveImage(image);
    let savedId = id;
    try {
      if (id) await r.updateTransaction(id, { ...input, attachment });
      else savedId = await r.addTransaction({ ...input, attachment });
    } catch (e) {
      if (attachment !== old?.attachment) deleteImage(attachment);
      throw e;
    }
    if (old?.attachment && old.attachment !== attachment) deleteImage(old.attachment);
    notify();
    return savedId!;
  },

  async deleteTransaction(id: number) {
    const r = await repo();
    const old = await r.getTransaction(id);
    await r.deleteTransaction(id);
    deleteImage(old?.attachment);
    notify();
  },

  getTransaction: (id: number) => repo().then(r => r.getTransaction(id)),
  transactions: (f: Parameters<Repo['transactions']>[0]) => repo().then(r => r.transactions(f)),
  summary: (scope: 'month' | 'year', y: number, m: number) => repo().then(r => r.summary(scope, y, m)),
  stats: (scope: 'month' | 'year', y: number, m: number) => repo().then(r => r.stats(scope, y, m)),
  home: () => repo().then(r => r.home()),

  getSetting: (k: string) => repo().then(r => r.getSetting(k)),
  setSetting: (k: string, v: string) => repo().then(r => r.setSetting(k, v)),

  // Sync bookkeeping: no notify(), so it never wakes the screens or re-triggers a sync.
  sync: {
    batch: () => repo().then(r => r.syncBatch()),
    ack: (e: { txId: number; seq: number }[]) => repo().then(r => r.syncAck(e)),
    all: () => repo().then(r => r.syncAll()),
    ackUpTo: (seq: number) => repo().then(r => r.syncAckUpTo(seq)),
    pending: () => repo().then(r => r.syncPendingCount()),
  },

  async clearAll() {
    await write(r => r.clearAll());
    deleteAllImages();
  },
  seedDemo: () => write(r => r.seedDemo()),
};
