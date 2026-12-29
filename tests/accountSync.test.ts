import { readdirSync, readFileSync } from 'node:fs';
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FitnessDB } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { chooseSettings, forgetRefused, otherSettings, syncOnce } from '../src/data/sync/engine';
import { canon, clean, merge } from '../src/data/sync/records';
import { dbName, openAccountData } from '../src/data/sync/account';
import { createCircuit } from '../src/domain/circuit/factory';
import { newMediaAsset } from '../src/domain/exercise/custom';
import type { Circuit, WorkoutSession } from '../src/domain/types';
import { FakeAccount } from './fixtures/fakeAccount';

const ME = 'user-1';
const open: FitnessDB[] = [];
let count = 0;
/** A browser that opened the app for the first time on this day. */
async function browser(now = 1_000_000 + count * 1_000_000, presets = true): Promise<FitnessDB> {
  const db = new FitnessDB(`browser-${count += 1}`);
  open.push(db);
  await ensureSeeded(db, now);
  if (presets) await ensurePresetCircuits(db, now);
  return db;
}
/** The app as it was before: ready-made content under random ids. */
async function oldBrowser(now?: number): Promise<FitnessDB> {
  const db = await browser(now);
  const n = count;
  await db.transaction('rw', db.circuits, db.journeys, db.folders, async () => {
    const swap = (id: string) => `old${n}-${id}`;
    const circuits = await db.circuits.toArray();
    const journeys = await db.journeys.toArray();
    const folders = await db.folders.toArray();
    await Promise.all([db.circuits.clear(), db.journeys.clear(), db.folders.clear()]);
    await db.folders.bulkAdd(folders.map((f) => ({ ...f, id: swap(f.id) })));
    await db.circuits.bulkAdd(circuits.map((c) => ({ ...c, id: swap(c.id), folderId: c.folderId && swap(c.folderId) })));
    await db.journeys.bulkAdd(journeys.map((j) => ({ ...j, id: swap(j.id), workoutIds: j.workoutIds.map(swap), perWeek: Object.fromEntries(Object.entries(j.perWeek ?? {}).map(([k, v]) => [swap(k), v])) })));
  });
  return db;
}
const session = (id: string, c: Circuit, more: Partial<WorkoutSession> = {}): WorkoutSession => ({ id, circuitId: c.id, circuitSnapshot: c, startedAt: 5, endedAt: 9, activeDurationMs: 4, endedEarly: false, sets: [], createdAt: 9, updatedAt: 9, ...more });
const live = async (db: FitnessDB) => (await db.circuits.toArray()).filter((c) => !c.deletedAt);
const settings = async (db: FitnessDB) => (await db.settings.get('settings'))!;
/** Everything both browsers should agree on. */
async function content(db: FitnessDB) {
  const all: Record<string, unknown> = {};
  for (const s of ['circuits', 'folders', 'journeys', 'sessions', 'schedule', 'equipment', 'categories'] as const) {
    all[s] = (await db.table(s).orderBy(':id').toArray()).map((x) => (s === 'equipment' || s === 'categories' ? { key: x.key, label: x.label, available: x.available } : JSON.parse(canon(x))));
  }
  return all;
}

let acc: FakeAccount;
beforeEach(() => { acc = new FakeAccount(); forgetRefused(); });
afterEach(async () => { for (const db of open.splice(0)) await db.delete(); });

describe('a new browser', () => {
  it('shows everything of the account, and never writes over it', async () => {
    const phone = await oldBrowser();
    const [first] = await live(phone);
    await phone.circuits.update(first.id, { name: 'My version', isFavorite: true, updatedAt: 77 });
    const own = { ...createCircuit(), name: 'Own' };
    await phone.circuits.add(own);
    await phone.sessions.bulkAdd([session('s1', own), session('s2', first)]);
    await phone.exercises.update('ex_burpee', { isFavorite: true, lastUsedAt: 9 });
    await phone.equipment.update('eq_kettlebell', { available: false });
    await phone.settings.update('settings', { pictureStyle: 'realistic', themeId: 'midnight', voiceName: 'Zosia' });
    await syncOnce(phone, ME, acc);
    const before = await content(phone);
    const rows = new Map(acc.rows);

    const laptop = await browser();
    const r = await syncOnce(laptop, ME, acc);
    expect(await content(laptop)).toEqual(before);
    expect(await settings(laptop)).toMatchObject({ pictureStyle: 'realistic', themeId: 'midnight' });
    expect((await settings(laptop)).voiceName).toBeUndefined();
    expect(await laptop.exercises.get('ex_burpee')).toMatchObject({ isFavorite: true, lastUsedAt: 9 });
    expect(r.kept).toBe(0);
    expect(acc.rows).toEqual(rows);
    expect(await otherSettings(laptop)).toBeUndefined();

    // Nothing left to do on either side.
    const sent = acc.pushes;
    await syncOnce(phone, ME, acc);
    await syncOnce(laptop, ME, acc);
    expect(acc.pushes).toBe(sent);
  });

  it('may be the first to sign in: the phone with the history still wins', async () => {
    const laptop = await browser();
    await syncOnce(laptop, ME, acc);
    const phone = await oldBrowser();
    const [c, d] = await live(phone);
    await phone.circuits.update(c.id, { name: 'Changed on the phone', updatedAt: 99_999_999 });
    await phone.sessions.bulkAdd([session('s1', c), session('s2', d)]);
    const road = (await phone.journeys.toArray()).find((j) => j.workoutIds.length)!;
    await phone.journeys.update(road.id, { status: 'active', updatedAt: 99_999_999 });
    await phone.sessions.update('s2', { journeyId: road.id });
    await phone.settings.update('settings', { pictureStyle: 'realistic' });
    const names = (await live(phone)).length;
    await syncOnce(phone, ME, acc);
    await syncOnce(laptop, ME, acc);
    expect(await content(laptop)).toEqual(await content(phone));
    expect((await live(laptop)).length).toBe(names);
    expect((await live(laptop)).filter((x) => x.name === 'Changed on the phone')).toHaveLength(1);
    expect((await laptop.journeys.toArray()).filter((j) => j.templateKey === road.templateKey)).toMatchObject([{ status: 'active' }]);
    expect((await settings(laptop)).pictureStyle).toBe('realistic');
    // Every link still leads somewhere.
    const ids = new Set((await laptop.circuits.toArray()).map((x) => x.id));
    const journeys = new Set((await laptop.journeys.toArray()).map((x) => x.id));
    for (const s of await laptop.sessions.toArray()) { expect(ids.has(s.circuitId)).toBe(true); if (s.journeyId) expect(journeys.has(s.journeyId)).toBe(true); }
    for (const j of await laptop.journeys.toArray()) for (const w of j.workoutIds) expect(ids.has(w)).toBe(true);
  });
});

describe('two browsers that were both used', () => {
  it('keeps the history and workouts of both, once', async () => {
    const [a, b] = [await oldBrowser(), await oldBrowser()];
    const [ca, cb] = [(await live(a))[3], (await live(b))[3]];
    expect(ca.templateKey).toBe(cb.templateKey);
    await a.sessions.add(session('sa', ca));
    await b.sessions.add(session('sb', cb));
    const own = { ...createCircuit(), name: 'Only on b' };
    await b.circuits.add(own);
    const both = (await live(a)).length;
    for (const db of [a, b, a]) await syncOnce(db, ME, acc);
    expect(await content(a)).toEqual(await content(b));
    expect((await live(a)).length).toBe(both + 1);
    expect((await a.sessions.toArray()).map((s) => [s.id, s.circuitId])).toEqual([['sa', ca.id], ['sb', ca.id]]);
  });

  it('keeps both versions of a ready-made workout changed in both', async () => {
    const [a, b] = [await oldBrowser(), await oldBrowser()];
    for (const [db, name] of [[a, 'A'], [b, 'B']] as const) await db.circuits.update((await live(db))[0].id, { name, updatedAt: 99_999_999 });
    for (const db of [a, b, a]) await syncOnce(db, ME, acc);
    expect((await live(a)).filter((c) => c.name === 'A' || c.name === 'B')).toHaveLength(2);
    expect(await content(a)).toEqual(await content(b));
  });

  it('asks about settings when both had their own', async () => {
    const [a, b] = [await browser(), await browser()];
    await a.settings.update('settings', { themeId: 'midnight' });
    await b.settings.update('settings', { pictureStyle: 'realistic' });
    await syncOnce(a, ME, acc);
    await syncOnce(b, ME, acc);
    expect(await settings(b)).toMatchObject({ themeId: 'midnight' });
    expect((await settings(b)).pictureStyle).toBeUndefined();
    expect(await otherSettings(b)).toMatchObject({ pictureStyle: 'realistic' });
    await chooseSettings(b, true);
    expect(await otherSettings(b)).toBeUndefined();
    await syncOnce(b, ME, acc);
    await syncOnce(a, ME, acc);
    expect((await settings(a)).pictureStyle).toBe('realistic');
    expect((await settings(a)).themeId).toBeUndefined();
    expect((await settings(a)).seedVersion).toBeGreaterThan(0);
  });
});

describe('afterwards', () => {
  async function pair() {
    const [a, b] = [await browser(undefined, false), await browser(undefined, false)];
    await syncOnce(a, ME, acc);
    await syncOnce(b, ME, acc);
    return [a, b] as const;
  }

  it('carries changes and deletions both ways, also of switches that go back', async () => {
    const [a, b] = await pair();
    const c = { ...createCircuit(), name: 'One' };
    await a.circuits.add(c);
    await a.exercises.update('ex_plank', { isFavorite: true });
    for (const db of [a, b]) await syncOnce(db, ME, acc);
    expect((await b.circuits.get(c.id))!.name).toBe('One');
    await b.circuits.delete(c.id);
    await b.exercises.update('ex_plank', { isFavorite: false });
    for (const db of [b, a]) await syncOnce(db, ME, acc);
    expect(await a.circuits.get(c.id)).toBeUndefined();
    expect((await a.exercises.get('ex_plank'))!.isFavorite).toBe(false);
    expect(await a.exercises.get('ex_plank')).toMatchObject({ name: expect.any(String) });
  });

  it('merges what two browsers changed offline in the same workout', async () => {
    const [a, b] = await pair();
    const c = { ...createCircuit(), name: 'One', tags: [] as string[] };
    await a.circuits.add(c);
    for (const db of [a, b]) await syncOnce(db, ME, acc);
    acc.online = false;
    await a.circuits.update(c.id, { name: 'From a', updatedAt: c.updatedAt + 1 });
    await b.circuits.update(c.id, { tags: ['b'], updatedAt: c.updatedAt + 2 });
    await expect(syncOnce(a, ME, acc)).rejects.toThrow('fetch');
    acc.online = true;
    for (const db of [a, b, a]) await syncOnce(db, ME, acc);
    for (const db of [a, b]) expect(await db.circuits.get(c.id)).toMatchObject({ name: 'From a', tags: ['b'] });
  });

  it('notices when another browser was faster between reading and sending', async () => {
    const [a, b] = await pair();
    await a.settings.update('settings', { themeId: 'midnight' });
    await b.settings.update('settings', { pictureStyle: 'realistic' });
    acc.before = () => syncOnce(b, ME, acc);
    await syncOnce(a, ME, acc);
    await syncOnce(b, ME, acc);
    for (const db of [a, b]) expect(await settings(db)).toMatchObject({ themeId: 'midnight', pictureStyle: 'realistic' });
  });

  it('keeps an edit made while the same workout was deleted elsewhere', async () => {
    const [a, b] = await pair();
    const c = { ...createCircuit(), name: 'One' };
    await a.circuits.add(c);
    for (const db of [a, b]) await syncOnce(db, ME, acc);
    await a.circuits.delete(c.id);
    await b.circuits.update(c.id, { name: 'Edited' });
    for (const db of [a, b, a]) await syncOnce(db, ME, acc);
    expect((await a.circuits.get(c.id))!.name).toBe('Edited');
  });

  it('agrees on one of two own equipment entries with the same key', async () => {
    const [a, b] = await pair();
    const item = { key: 'bosu', label: 'Bosu', icon: 'BO', available: true, isCustom: true, sortOrder: 99, createdAt: 1, updatedAt: 1 };
    await a.equipment.add({ ...item, id: 'a1' });
    await b.equipment.add({ ...item, id: 'b1' });
    for (const db of [b, a, b, a]) await syncOnce(db, ME, acc);
    for (const db of [a, b]) expect((await db.equipment.where('key').equals('bosu').toArray()).map((x) => x.id)).toEqual(['a1']);
  });

  it('brings photos, leaves library imports and too large files, and stops asking when refused', async () => {
    const [a, b] = await pair();
    const small = newMediaAsset(new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }), { type: 'own-upload' });
    const library = newMediaAsset(new Blob([new Uint8Array([4])], { type: 'image/png' }), { type: 'own-upload' });
    const large = newMediaAsset(new Blob([new Uint8Array(4_100_000)], { type: 'video/mp4' }), { type: 'own-upload' });
    await a.media.bulkAdd([small, library, large]);
    await a.exerciseMedia.add({ id: 'ex_plank', illustrationAssetId: library.id, updatedAt: 1 } as never);
    expect((await syncOnce(a, ME, acc)).kept).toBe(1);
    await syncOnce(b, ME, acc);
    const got = await b.media.toArray();
    expect(got.map((m) => m.id)).toEqual([small.id]);
    expect([...new Uint8Array(await got[0].blob.arrayBuffer())]).toEqual([1, 2, 3]);
    const sent = acc.pushes;
    await syncOnce(b, ME, acc);
    expect(acc.pushes).toBe(sent);
    await b.media.delete(small.id);
    for (const db of [b, a]) await syncOnce(db, ME, acc);
    expect(await a.media.get(small.id)).toBeUndefined();
    expect(await a.media.get(library.id)).toBeDefined();

    acc.room = 10;
    await a.media.add({ ...small, id: 'again' });
    expect(await syncOnce(a, ME, acc)).toMatchObject({ kept: 2, full: true });
    const tries = acc.pushes;
    expect((await syncOnce(a, ME, acc)).kept).toBe(2);
    expect(acc.pushes).toBe(tries);
  });

  it('waits with exercises this version does not have yet', async () => {
    const [a] = await pair();
    acc.rev += 1;
    acc.rows.set('exercises|ex_future', { s: 'exercises', i: 'ex_future', r: acc.rev, d: { builtin: true, isFavorite: true } });
    await syncOnce(a, ME, acc);
    await syncOnce(a, ME, acc);
    expect(acc.rows.get('exercises|ex_future')!.d).toMatchObject({ isFavorite: true });
    const plank = (await a.exercises.get('ex_plank'))!;
    await a.exercises.add({ ...plank, id: 'ex_future', isFavorite: false });
    await syncOnce(a, ME, acc);
    await syncOnce(a, ME, acc);
    expect((await a.exercises.get('ex_future'))!.isFavorite).toBe(true);
    expect(acc.rows.get('exercises|ex_future')!.d).toMatchObject({ isFavorite: true });
  });

  it('uploads again when the account was emptied', async () => {
    const [a] = await pair();
    await a.circuits.add({ ...createCircuit(), name: 'One' });
    await syncOnce(a, ME, acc);
    acc.rows.clear();
    acc.rev = 0;
    await syncOnce(a, ME, acc);
    expect(acc.of('circuits')).toHaveLength(1);
    expect(await a.circuits.count()).toBe(1);
  });
});

describe('records', () => {
  it('compares by content, not by the order of keys', () => {
    expect(canon({ b: 1, a: { d: undefined, c: [2] } })).toBe(canon({ a: { c: [2] }, b: 1 }));
    expect(clean({ a: 'x\u0000y', b: ['\ud800z', '💪', '💪\udcaa', '\ud83d💪'] })).toEqual({ a: 'xy', b: ['z', '💪', '💪', '💪'] });
    expect(merge({ a: 1, b: 1, updatedAt: 1 }, { a: 2, updatedAt: 2 }, { a: 3, b: 1, c: 1, updatedAt: 3 })).toEqual({ a: 3, c: 1, updatedAt: 3 });
  });

  it('has nothing in the source that stops older iPhones from reading the app (lookbehind needs iOS 16.4)', () => {
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f));
    expect(files.length).toBeGreaterThan(100);
    expect(files.filter((f) => /\(\?<[!=]/.test(readFileSync(`src/${f}`, 'utf8')))).toEqual([]);
  });

  it('gives a second person on the same browser a database of their own', () => {
    const m = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k) };
    try {
      expect(dbName()).toBe('my-fitness-app');
      m.set('coach-chat', '["mine"]');
      expect(openAccountData('ann')).toBe(false);
      expect(dbName()).toBe('my-fitness-app');
      expect(openAccountData('ben')).toBe(true);
      expect(dbName()).toBe('my-fitness-app-ben');
      expect(m.get('coach-chat')).toBeUndefined();
      expect(openAccountData('ben')).toBe(false);
      expect(openAccountData('ann')).toBe(true);
      expect([dbName(), m.get('coach-chat')]).toEqual(['my-fitness-app', '["mine"]']);
    } finally { delete (globalThis as { localStorage?: unknown }).localStorage; }
  });

});
