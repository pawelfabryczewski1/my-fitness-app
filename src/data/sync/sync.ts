// When to sync, and what the person sees of it. The work itself is in engine.ts.
import Dexie from 'dexie';
import { create } from 'zustand';
import { getClient } from '../../access/client';
import { signOut, useAccess } from '../../access/session';
import { db } from '../db';
import { chooseSettings, forgetRefused, otherSettings, syncOnce, type Remote } from './engine';
import { forgetAccount, markSynced, wasSynced } from './account';
import { STORES, TABLES, type Store } from './records';

interface SyncState {
  /** 'off' = no account in use. */
  status: 'off' | 'saving' | 'saved' | 'offline' | 'error' | 'full';
  /** When everything was last in the account. */
  at?: number;
  /** Changes still on their way. */
  waiting: number;
  /** Files and records that stay in this browser. */
  kept: number;
  /** First time in this browser: the app waits for your data. */
  first: boolean;
  /** This browser and the account both had settings of their own. */
  ask: boolean;
}
export const useSync = create<SyncState>()(() => ({ status: 'off', waiting: 0, kept: 0, first: false, ask: false }));

const AFTER_CHANGE = 3_000;
const LOOK_EVERY = 60_000;
/** Without an answer by then the app opens, and the data comes in when it does. */
const FIRST_WAIT = 12_000;

async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const c = await getClient();
  const { data, error } = await c.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}
const remote: Remote = {
  pull: (after) => call('sync_pull', { p_after: after }),
  push: (rows) => call('sync_push', { p_rows: rows }),
  file: (id) => call('sync_file', { p_id: id }),
};

let account: string | null = null;
let running = false;
let again = false;
let timer: number | undefined;
/** Where something may have changed since the last round. */
let dirty = new Set<Store>(STORES);

const later = (ms: number) => { window.clearTimeout(timer); timer = window.setTimeout(() => void syncNow(), ms); };

/** One tab at a time: they share the database. */
async function alone(work: () => Promise<void>): Promise<boolean> {
  if (!navigator.locks) { await work(); return true; }
  return navigator.locks.request(`levelapp-sync-${account}`, { ifAvailable: true }, async (lock) => { if (lock) await work(); return !!lock; });
}

export async function syncNow(): Promise<void> {
  const me = account;
  if (!me) return;
  if (running) { again = true; return; }
  running = true;
  window.clearTimeout(timer);
  const look = dirty;
  dirty = new Set();
  try {
    const mine = await alone(async () => {
      const r = await syncOnce(db, me, remote, new Set([...look, 'prefs', 'media']), (waiting) => {
        if (waiting || useSync.getState().waiting) useSync.setState({ waiting, ...(waiting && { status: 'saving' as const }) });
      });
      if (account !== me) return;
      if (r.renamed.size) renameSavedWorkout(r.renamed);
      markSynced(me);
      useSync.setState({ status: r.full ? 'full' : 'saved', at: Date.now(), waiting: 0, kept: r.kept, first: false, ask: !!(await otherSettings(db)) });
    });
    if (!mine) { for (const s of look) dirty.add(s); later(AFTER_CHANGE); useSync.setState({ first: false }); }
  } catch (e) {
    for (const s of look) dirty.add(s);
    if (account !== me) return;
    console.warn('account sync', e);
    const offline = !navigator.onLine || /fetch|network|load failed/i.test(String((e as Error)?.message));
    useSync.setState({ status: offline ? 'offline' : 'error', first: false });
    later(LOOK_EVERY);
  } finally {
    running = false;
    if (again) { again = false; later(500); }
  }
}
export async function saveNow() {
  while (running) await new Promise((r) => setTimeout(r, 200));
  forgetRefused();
  for (const s of STORES) dirty.add(s);
  await syncNow();
}

/** A workout in progress still finds its plan after ready-made workouts of two browsers became one. */
function renameSavedWorkout(names: Map<string, string>) {
  try {
    const raw = localStorage.getItem('player-session');
    if (raw) localStorage.setItem('player-session', raw.replace(/"([^"\\]+)"/g, (q, v: string) => (names.has(v) ? `"${names.get(v)!}"` : q)));
  } catch { /* the workout can be started again */ }
}

function use(id: string | null) {
  if (id === account) return;
  account = id;
  window.clearTimeout(timer);
  if (!id) { useSync.setState({ status: 'off', waiting: 0, kept: 0, first: false, ask: false }); return; }
  dirty = new Set(STORES);
  const first = !wasSynced(id);
  useSync.setState({ status: 'saving', first });
  if (first) window.setTimeout(() => useSync.setState({ first: false }), FIRST_WAIT);
  void syncNow();
}

let started = false;
export function startAccountSync() {
  if (started) return;
  started = true;
  const follow = () => { const { gate, me } = useAccess.getState(); use(gate === 'ready' && me ? me.profile.id : null); };
  useAccess.subscribe(follow);
  follow();
  // Every write to the database, whichever screen or tab made it.
  Dexie.on('storagemutated', (parts) => {
    if (!account) return;
    let any = false;
    for (const part of Object.keys(parts)) {
      const [, , name, table] = part.split('/');
      if (name !== db.name) continue;
      const s = [...TABLES, 'media' as const].find((x) => x === table);
      if (s) { dirty.add(s); any = true; }
    }
    if (any) later(AFTER_CHANGE);
  });
  window.addEventListener('online', () => later(500));
  document.addEventListener('visibilitychange', () => {
    // Leaving: send what is left. Coming back: see what other browsers did.
    if (document.visibilityState === 'visible' || dirty.size) void syncNow();
  });
  window.setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) void syncNow(); }, LOOK_EVERY);
}

export async function answerSettings(mine: boolean) {
  await chooseSettings(db, mine);
  useSync.setState({ ask: false });
}

/** Signs out and takes your data out of this browser. Only when all of it is in the account. */
export async function removeFromBrowser(): Promise<boolean> {
  const id = account;
  if (!id) return false;
  await saveNow();
  const s = useSync.getState();
  if (s.status !== 'saved' || s.waiting) return false;
  use(null);
  await signOut();
  db.close();
  await Dexie.delete(db.name);
  forgetAccount(id);
  location.reload();
  return true;
}
