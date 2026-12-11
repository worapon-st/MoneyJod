// Achievements: evaluate, then keep every unlock (deleting records never takes one away).
import { database, store } from '../db';
import { ACHIEVEMENTS, TIER_POINTS, type AchievementDef } from './defs';
import { evaluate } from './evaluate';
import { loadEvents } from './events';

export * from './defs';
export { track } from './events';

const KEY_UNLOCKED = 'achUnlocked'; // JSON { id: unlockedAt ms }
const KEY_SEEN = 'achSeenAt'; // ms: unlocks after this show as new

export interface Achievement extends AchievementDef {
  done: boolean;
  value?: number;
  unlockedAt?: number;
  fresh: boolean;
}

export interface AchievementState {
  list: Achievement[];
  points: number;
  maxPoints: number;
  unlocked: number;
}

const parse = <T,>(s: string | null, fallback: T): T => {
  try {
    return s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
};

export async function loadAchievements(now = Date.now()): Promise<AchievementState> {
  const [db, events, sheetUrl, lastSync, keptRaw, seenRaw] = await Promise.all([
    database(),
    loadEvents(),
    store.getSetting('sheetUrl'),
    store.getSetting('sheetLastSync'),
    store.getSetting(KEY_UNLOCKED),
    store.getSetting(KEY_SEEN),
  ]);
  const results = await evaluate(db, { sheetUrl, lastSync }, undefined, events);
  const kept = parse<Record<string, number>>(keptRaw, {});
  const seenAt = Number(seenRaw ?? 0);

  let changed = false;
  for (const [id, p] of Object.entries(results)) {
    if (p.done && !kept[id]) {
      kept[id] = now;
      changed = true;
    }
  }
  if (changed) await store.setSetting(KEY_UNLOCKED, JSON.stringify(kept));

  const list = ACHIEVEMENTS.map(def => {
    const unlockedAt = kept[def.id];
    return { ...def, done: !!unlockedAt, value: results[def.id]?.value, unlockedAt, fresh: !!unlockedAt && unlockedAt > seenAt };
  });
  const won = list.filter(x => x.done);
  return {
    list,
    unlocked: won.length,
    points: won.reduce((s, x) => s + TIER_POINTS[x.tier], 0),
    maxPoints: list.reduce((s, x) => s + TIER_POINTS[x.tier], 0),
  };
}

/** Clears the "new" marks. */
export const markAchievementsSeen = (now = Date.now()) => store.setSetting(KEY_SEEN, String(now));
