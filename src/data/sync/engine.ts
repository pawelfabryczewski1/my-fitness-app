// Keeps this browser's database and the account in step. How it works (DECISIONS.md D164):
//  - For every record it remembers the text both sides last agreed on ("base") and the server's number for it.
//  - Local text differs from base → send it. A higher number on the server → fetch it. Both → merge.
//    So it notices every change, whichever screen made it, and needs no clock to be right.
//  - The account is always read before anything is sent, so a new browser can never write over it.
import type { FitnessDB, SyncRow } from '../db';
import type { Journey, MediaAsset } from '../../domain/types';
import { blobToDataUrl, dataUrlToBlob } from '../../domain/exercise/libraryFile';
import { canon, clean, decode, encode, isPristine, merge, mergeFirst, STORES, TABLES, untouched, type Data, type Store } from './records';
import { readPrefs, writePref } from './prefs';

export interface Pulled { s: string; i: string; r: number; d: Data | null }
export interface Change { s: Store; i: string; d: Data | null; b: number }
interface Ref { s: string; i: string }
/** The three functions of the server. They throw when it can't be reached or refuses. */
export interface Remote {
  pull(after: number): Promise<{ rows: Pulled[]; last: number; head: number }>;
  push(rows: Change[]): Promise<{ before: number; head: number; done: (Ref & { r: number })[]; stale: Ref[]; refused: Ref[]; full: boolean }>;
  file(id: string): Promise<Data | null>;
}
export interface Result {
  /** Records that stay in this browser: too large, or the account is full. */
  kept: number;
  full: boolean;
  /** Ids that were replaced, old → new, when ready-made content of two browsers became one. */
  renamed: Map<string, string>;
}

/** Larger files (long videos) stay in the browser they were added in. */
export const MAX_FILE = 4_000_000;
const MAX_RECORD = 900_000;
const BATCH = 1_000_000;
const CURSOR = '#cursor';
/** Settings of this browser that lost to the account's when they first met; the person may still choose them. */
const OTHER_SETTINGS = '#settings';

const keyOf = (s: string, i: string) => `${s}|${i}`;
const isStore = (s: string): s is Store => (STORES as readonly string[]).includes(s);
const table = (db: FitnessDB, s: Store) => db.table<{ id: string }, string>(s);
const allTables = (db: FitnessDB) => [...TABLES.map((s) => db.table(s)), db.media, db.exerciseMedia, db.syncState];
const metaOf = ({ blob: _, ...meta }: MediaAsset): Data => encode('media', meta)!;

// ---------- reading what is here ----------

/** Everything of one store that belongs in the account, by id. */
async function localData(db: FitnessDB, s: Store, account: string): Promise<Map<string, Data>> {
  if (s === 'prefs') return readPrefs(account);
  if (s === 'media') {
    // Files imported for the exercise library belong to the browser of whoever imports them (D100).
    const library = JSON.stringify(await db.exerciseMedia.toArray());
    return new Map((await db.media.toArray()).filter((m) => !library.includes(m.id)).map((m) => [m.id, { ...metaOf(m), size: m.blob.size }]));
  }
  const out = new Map<string, Data>();
  await table(db, s).each((rec) => { const d = encode(s, rec); if (d) out.set(rec.id, d); });
  return out;
}

// ---------- from the account ----------

/** Two browsers each added the ready-made content under ids of their own: the account's stays. */
async function joinReadyMade(db: FitnessDB, rows: Pulled[], known: Map<string, SyncRow>, first: boolean): Promise<Map<string, string>> {
  const renamed = new Map<string, string>();
  const fresh = (s: Store, id: string) => !known.has(keyOf(s, id));
  const oldest = <T extends Data>(list: T[]) => [...list].sort((a, b) => Number(a.createdAt) - Number(b.createdAt))[0];
  const incoming = (s: Store) => rows.filter((r) => r.s === s && r.d).map((r): Data & { id: string } => ({ ...r.d!, id: r.i }));

  const folders = incoming('folders').filter((f) => !f.deletedAt);
  for (const mine of folders.length ? await db.folders.toArray() : []) {
    const theirs = folders.find((f) => String(f.name).trim().toLowerCase() === mine.name.trim().toLowerCase());
    if (!theirs || theirs.id === mine.id || mine.deletedAt || !fresh('folders', mine.id)) continue;
    await db.folders.delete(mine.id);
    renamed.set(mine.id, theirs.id);
  }

  const circuits = incoming('circuits').filter((c) => c.templateKey);
  const myCircuits = circuits.length ? (await db.circuits.toArray()).filter((c) => c.templateKey) : [];
  for (const key of new Set(circuits.map((c) => c.templateKey))) {
    const theirs = oldest(circuits.filter((c) => c.templateKey === key));
    const mine = oldest(myCircuits.filter((c) => c.templateKey === key) as unknown as (Data & { id: string })[]);
    if (!mine || mine.id === theirs.id || !fresh('circuits', mine.id) || !(first || mine.id.startsWith('tpl_'))) continue;
    // Changed in both browsers: both stay, nothing is lost.
    if (!untouched(mine) && !untouched(theirs) && !mine.deletedAt) continue;
    await db.circuits.delete(mine.id);
    // Your version, under the account's id.
    if (!mine.deletedAt && !untouched(mine)) await db.circuits.put({ ...mine, id: theirs.id } as never);
    else if (mine.isFavorite && !theirs.isFavorite) await db.circuits.put({ ...theirs, isFavorite: true } as never);
    renamed.set(mine.id, theirs.id);
  }

  const nameOf = (j: Data) => (j.defId ? `def:${String(j.defId)}` : j.templateKey);
  const open = (j: Data) => !j.deletedAt && !(j.defId && j.status === 'completed');
  const journeys = incoming('journeys').filter(nameOf);
  const theirSessions = new Set([...incoming('sessions'), ...(await db.sessions.toArray())].map((x) => x.journeyId));
  const myJourneys = journeys.length ? (await db.journeys.toArray()).filter((j) => nameOf(j as never)) : [];
  for (const key of new Set(journeys.map(nameOf))) {
    const all = journeys.filter((j) => nameOf(j) === key);
    const theirs = oldest(all.some(open) ? all.filter(open) : all);
    const mine = oldest(myJourneys.filter((j) => nameOf(j as never) === key) as unknown as (Data & { id: string })[]);
    if (!mine || mine.id === theirs.id || !fresh('journeys', mine.id) || !(first || mine.id.startsWith('jny_'))) continue;
    if (key && String(key).startsWith('def:') && !(open(mine) && open(theirs))) continue;
    const used = (j: Data & { id: string }) => j.status !== 'paused' || theirSessions.has(j.id);
    await db.journeys.delete(mine.id);
    if (!mine.deletedAt && used(mine) && !used(theirs)) await db.journeys.put({ ...mine, id: theirs.id } as unknown as Journey);
    renamed.set(mine.id, theirs.id);
  }

  if (renamed.size) {
    // Ids are unique texts, so replacing them wherever they are quoted reaches every field, also new ones.
    const any = /"((?:[^"\\]|\\.)*)"/g;
    for (const s of TABLES) {
      const changed: { id: string }[] = [];
      await table(db, s).each((rec) => {
        const { id, ...rest } = rec;
        const text = JSON.stringify(rest);
        const next = text.replace(any, (q, v: string) => (renamed.has(v) ? `"${renamed.get(v)!}"` : q));
        if (next !== text) changed.push({ ...(JSON.parse(next) as object), id });
      });
      if (changed.length) await table(db, s).bulkPut(changed);
    }
  }
  return renamed;
}

/** Two of your own additions with the same key: the smaller id stays, in every browser alike. */
async function keyTaken(db: FitnessDB, s: Store, id: string, data: Data | null): Promise<boolean> {
  if ((s !== 'equipment' && s !== 'categories') || !data?.key) return false;
  const other = await db.table<{ id: string }>(s).where('key').equals(String(data.key)).first();
  if (!other || other.id === id) return false;
  if (other.id < id) return true;
  await table(db, s).delete(other.id);
  return false;
}

async function applyRows(db: FitnessDB, account: string, all: Pulled[], cursor: number, first: boolean): Promise<Map<string, string>> {
  const prefs: [string, Data][] = [];
  const renamed = await db.transaction('rw', allTables(db), async () => {
    const known = new Map((await db.syncState.toArray()).map((r) => [r.key, r]));
    const rows = all.filter((r) => isStore(r.s));
    const names = await joinReadyMade(db, rows, known, first);
    const state: SyncRow[] = [];
    for (const s of STORES) {
      const mine = rows.filter((r) => r.s === s);
      if (!mine.length) continue;
      const here = s === 'prefs' ? readPrefs(account) : undefined;
      const records = here ? [] : await table(db, s).bulkGet(mine.map((r) => r.i));
      const puts: object[] = [];
      const deletes: string[] = [];
      for (const [n, row] of mine.entries()) {
        const old = known.get(keyOf(s, row.i));
        const base = old && !old.waiting ? old.base : null;
        const theirs = row.d === null ? null : canon(row.d);
        const save = (waiting?: boolean) => state.push({ key: keyOf(s, row.i), store: s, id: row.i, base: theirs, rev: row.r, ...(waiting && { waiting: 1 as const }) });
        const rec = records[n];

        if (s === 'media') {
          // Files are fetched one by one afterwards.
          if (row.d === null && rec) deletes.push(row.i);
          save(row.d !== null && !rec);
          continue;
        }
        const local = here ? here.get(row.i) : rec && encode(s, rec);
        const ours = local ? canon(local) : null;
        let next: Data | null = row.d;
        if (ours !== null && ours !== theirs && ours !== base) {
          if (row.d === null) next = local!;
          else if (base !== null) next = merge(JSON.parse(base) as Data, local!, row.d);
          else next = names.size && [...names.values()].includes(row.i) ? local! : mergeFirst(s, local!, row.d);
        }
        if (s === 'settings' && base === null && local && row.d && ours !== theirs && !isPristine(local) && !isPristine(row.d)) {
          state.push({ key: OTHER_SETTINGS, store: OTHER_SETTINGS, id: '', base: ours, rev: 0 });
        }
        if (canon(next) === (ours ?? 'null')) { save(); continue; }
        if (here) { if (next) prefs.push([row.i, next]); save(); continue; }
        if (await keyTaken(db, s, row.i, next)) { save(); continue; }
        const out = decode(s, row.i, next, rec);
        if (out === 'wait') { save(true); continue; }
        if (out === 'delete') deletes.push(row.i); else puts.push(out);
        save();
      }
      if (deletes.length) await table(db, s).bulkDelete(deletes);
      if (puts.length) await table(db, s).bulkPut(puts as { id: string }[]);
    }
    await db.syncState.bulkPut([...state, { key: CURSOR, store: CURSOR, id: '', base: null, rev: cursor }]);
    return names;
  });
  for (const [id, data] of prefs) writePref(account, id, data);
  return renamed;
}

/** Fetches what changed in the account. */
async function pull(db: FitnessDB, account: string, remote: Remote): Promise<Map<string, string>> {
  let after = (await db.syncState.get(CURSOR))?.rev ?? -1;
  const rows: Pulled[] = [];
  let first = after < 0;
  let page = await remote.pull(Math.max(after, 0));
  if (page.head < after) {
    // The account starts anew (its data was restored or removed): meet it as for the first time.
    await db.syncState.clear();
    first = true;
    page = await remote.pull(0);
  }
  for (after = Math.max(after, 0); ; page = await remote.pull(after)) {
    rows.push(...page.rows);
    after = first && !page.rows.length ? page.head : page.last;
    if (!page.rows.length || after >= page.head) break;
  }
  // A record changed while the pages came in is listed twice: the last one counts.
  const latest = [...new Map(rows.map((r) => [keyOf(r.s, r.i), r])).values()];
  if (!latest.length && !first) return new Map();
  return applyRows(db, account, latest, after, first);
}

/** Photos that are in the account but not here yet, and built-in content a newer version of the app has brought by now. */
async function fetchWaiting(db: FitnessDB, account: string, remote: Remote): Promise<void> {
  const waiting = await db.syncState.where('waiting').equals(1).toArray();
  for (const w of waiting.filter((x) => x.store === 'media')) {
    const d = await remote.file(w.id);
    if (!d || typeof d.b64 !== 'string') continue;
    const { b64, size: _, ...meta } = d;
    const blob = dataUrlToBlob(`data:${String(meta.mime)};base64,${b64}`);
    await db.transaction('rw', db.media, db.syncState, async () => {
      await db.media.put({ ...meta, id: w.id, blob } as unknown as MediaAsset);
      await db.syncState.update(w.key, { waiting: undefined });
    });
  }
  const others = waiting.filter((x) => x.store !== 'media' && x.base !== null);
  const now: Pulled[] = [];
  for (const w of others) if (await table(db, w.store as Store).get(w.id)) now.push({ s: w.store, i: w.id, r: w.rev, d: JSON.parse(w.base!) as Data });
  if (now.length) await applyRows(db, account, now, (await db.syncState.get(CURSOR))?.rev ?? 0, false);
}

// ---------- to the account ----------

/** What the server refused, so a photo that doesn't fit isn't uploaded again and again. "Save now" tries once more. */
const refused = new Map<string, string | null>();
export const forgetRefused = () => refused.clear();

interface Outgoing extends Change { text: string | null }

async function changes(db: FitnessDB, account: string, stores: Iterable<Store>): Promise<{ list: Outgoing[]; kept: number }> {
  return db.transaction('r', allTables(db), async () => {
    const list: Outgoing[] = [];
    let kept = 0;
    for (const s of STORES.filter((x) => [...stores].includes(x))) {
      const known = new Map((await db.syncState.where('store').equals(s).toArray()).map((r) => [r.id, r]));
      const here = await localData(db, s, account);
      for (const [i, d] of here) {
        const k = known.get(i);
        const text = canon(d);
        if (k?.waiting || (k && k.base === text)) continue;
        if ((s === 'media' ? Number(d.size) > MAX_FILE : text.length > MAX_RECORD) || refused.get(keyOf(s, i)) === text) { kept += 1; continue; }
        list.push({ s, i, d, b: k?.rev ?? 0, text });
      }
      // Settings and choices are never deleted; not finding one only means it was never set here.
      if (s === 'settings' || s === 'prefs') continue;
      for (const k of known.values()) if (k.base !== null && !k.waiting && !here.has(k.id)) list.push({ s, i: k.id, d: null, b: k.rev, text: null });
    }
    return { list, kept };
  });
}

function batches(list: Outgoing[]): Outgoing[][] {
  const out: Outgoing[][] = [];
  let size = Infinity;
  for (const c of list) {
    const n = c.s === 'media' ? BATCH : (c.text?.length ?? 0) + 100;
    if (size + n > BATCH || out.at(-1)!.length >= 400) { out.push([]); size = 0; }
    out.at(-1)!.push(c);
    size += n;
  }
  return out;
}

async function body(db: FitnessDB, c: Outgoing): Promise<Change> {
  let d = c.d;
  if (c.s === 'media' && d) {
    const blob = (await db.media.get(c.i))?.blob;
    d = blob ? { ...d, b64: (await blobToDataUrl(blob)).split(',', 2)[1] } : null;
  }
  return { s: c.s, i: c.i, d: d && clean(d), b: c.b };
}

/** Sends what changed here. True when something had moved on in the account, so it has to be fetched first. */
async function push(db: FitnessDB, account: string, remote: Remote, stores: Iterable<Store>, result: Result, onWaiting?: (n: number) => void): Promise<boolean> {
  const { list, kept } = await changes(db, account, stores);
  result.kept = kept;
  let stale = false;
  let left = list.length;
  for (const batch of batches(list)) {
    onWaiting?.(left);
    const answer = await remote.push(await Promise.all(batch.map((c) => body(db, c))));
    const sent = new Map(batch.map((c) => [keyOf(c.s, c.i), c]));
    await db.transaction('rw', db.syncState, async () => {
      await db.syncState.bulkPut(answer.done.map((x) => ({ key: keyOf(x.s, x.i), store: x.s, id: x.i, base: sent.get(keyOf(x.s, x.i))!.text, rev: x.r })));
      // Nobody else wrote in between, so there is no need to fetch our own changes.
      const cursor = await db.syncState.get(CURSOR);
      if (cursor && cursor.rev === answer.before) await db.syncState.put({ ...cursor, rev: answer.head });
    });
    stale ||= answer.stale.length > 0;
    for (const x of answer.refused) refused.set(keyOf(x.s, x.i), sent.get(keyOf(x.s, x.i))!.text);
    result.kept += answer.refused.length;
    result.full ||= answer.full;
    left -= batch.length;
  }
  onWaiting?.(0);
  return stale;
}

/** One round: fetch, merge, send. `stores` = where to look for changes made here. */
export async function syncOnce(db: FitnessDB, account: string, remote: Remote, stores: Iterable<Store> = STORES, onWaiting?: (n: number) => void): Promise<Result> {
  const result: Result = { kept: 0, full: false, renamed: new Map() };
  let look = new Set(stores);
  for (let round = 0; round < 5; round += 1) {
    for (const [a, b] of await pull(db, account, remote)) result.renamed.set(a, b);
    // A merge can touch any store, and photos wait for nothing else.
    if (result.renamed.size) look = new Set(STORES);
    if (!(await push(db, account, remote, look, result, onWaiting))) break;
  }
  await fetchWaiting(db, account, remote);
  return result;
}

// ---------- the settings question ----------

export const otherSettings = async (db: FitnessDB): Promise<Data | undefined> => {
  const row = await db.syncState.get(OTHER_SETTINGS);
  return row?.base ? (JSON.parse(row.base) as Data) : undefined;
};
/** Your answer: the settings this browser had, or the account's, which are in use already. */
export async function chooseSettings(db: FitnessDB, mine: boolean): Promise<void> {
  await db.transaction('rw', db.settings, db.syncState, async () => {
    const data = await otherSettings(db);
    if (mine && data) await db.settings.put(decode('settings', 'settings', data, await db.settings.get('settings')) as never);
    await db.syncState.delete(OTHER_SETTINGS);
  });
}
