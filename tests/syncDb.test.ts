// The account's side of the sync (supabase/migrations/*_sync.sql) on a real PostgreSQL.
// Needs LEVELAPP_TEST_PG like accessDb.test.ts; skipped when it is not set.
import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { FitnessDB } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { syncOnce, type Remote } from '../src/data/sync/engine';
import { canon } from '../src/data/sync/records';
import { newMediaAsset } from '../src/domain/exercise/custom';

const PG_URL = process.env.LEVELAPP_TEST_PG;
const read = (f: string) => readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8');
const ACCESS = read('20261221000000_access.sql');
const SYNC = read('20261229000000_sync.sql');
const STUB = readFileSync(new URL('./fixtures/supabase-stub.sql', import.meta.url), 'utf8');

interface Who { id: string; session: string }
type Answer = { rows: { s: string; i: string; r: number; d: unknown }[]; last: number; head: number } & Awaited<ReturnType<Remote['push']>>;

describe.skipIf(!PG_URL)('account data in the database', () => {
  let admin: pg.Client;
  let db: pg.Client;
  let url: string;
  const dbName = `levelapp_sync_${Date.now()}`;
  const clients: pg.Client[] = [];

  async function as<T>(who: Who | null, q: string, params: unknown[] = [], c = db): Promise<T[]> {
    await c.query('begin');
    try {
      await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(who ? { sub: who.id, session_id: who.session, aal: 'aal1' } : {})]);
      await c.query(`set local role ${who ? 'authenticated' : 'anon'}`);
      const r = await c.query(q, params);
      await c.query('commit');
      return r.rows as T[];
    } catch (e) { await c.query('rollback'); throw e; }
  }
  const pull = async (who: Who | null, after = 0, c = db) => (await as<{ r: Answer }>(who, 'select public.sync_pull($1) r', [after], c))[0].r;
  const push = async (who: Who | null, rows: unknown[], c = db) => (await as<{ r: Answer }>(who, 'select public.sync_push($1) r', [JSON.stringify(rows)], c))[0].r;
  const file = async (who: Who, id: string, c = db) => (await as<{ r: Record<string, unknown> | null }>(who, 'select public.sync_file($1) r', [id], c))[0].r;
  async function connect() { const c = new pg.Client({ connectionString: url }); await c.connect(); clients.push(c); return c; }
  async function person(email: string, status = 'active'): Promise<Who> {
    const [u] = (await db.query(`insert into auth.users (email, email_confirmed_at) values ($1, now()) returning id`, [email])).rows;
    await db.query(`update public.profiles set status = $2, pending_reason = null where id = $1`, [u.id, status]);
    const [s] = (await db.query(`insert into auth.sessions (user_id) values ($1) returning id`, [u.id])).rows;
    return { id: u.id, session: s.id };
  }
  let ann: Who;
  let ben: Who;

  beforeAll(async () => {
    admin = new pg.Client({ connectionString: PG_URL });
    await admin.connect();
    await admin.query(`create database ${dbName}`);
    const u = new URL(PG_URL!);
    u.pathname = `/${dbName}`;
    url = u.toString();
    db = new pg.Client({ connectionString: url });
    await db.connect();
    // Every deploy runs all migrations again.
    for (const q of [STUB, ACCESS, SYNC, ACCESS, SYNC]) await db.query(q);
    ann = await person('ann@example.com');
    ben = await person('ben@example.com');
  }, 60_000);
  afterAll(async () => {
    for (const c of [...clients, db]) await c?.end();
    await admin?.query(`drop database if exists ${dbName} with (force)`);
    await admin?.end();
  });

  it('keeps one person out of the data of another, and everybody out of the tables', async () => {
    await push(ann, [{ s: 'circuits', i: 'c1', d: { name: 'Mine' }, b: 0 }, { s: 'media', i: 'm1', d: { mime: 'image/png', b64: 'QUJD' }, b: 0 }]);
    expect((await pull(ben)).rows).toEqual([]);
    expect(await file(ben, 'm1')).toBeNull();
    expect((await push(ben, [{ s: 'circuits', i: 'c1', d: { name: 'His' }, b: 0 }])).done).toHaveLength(1);
    expect((await pull(ann)).rows).toMatchObject([{ i: 'c1', d: { name: 'Mine' } }, { i: 'm1', d: { mime: 'image/png' } }]);
    expect((await pull(ann)).rows[1].d).not.toHaveProperty('b64');
    expect(await file(ann, 'm1')).toEqual({ mime: 'image/png', b64: 'QUJD' });
    for (const t of ['user_records', 'user_sync']) {
      await expect(as(ann, `select * from public.${t}`)).rejects.toThrow('permission denied');
      await expect(as(ann, `delete from public.${t}`)).rejects.toThrow('permission denied');
    }
    await expect(pull(null)).rejects.toThrow('permission denied');
    await expect(push(null, [])).rejects.toThrow('permission denied');
  });

  it('refuses suspended accounts and signed-out sessions', async () => {
    const carl = await person('carl@example.com', 'suspended');
    await expect(pull(carl)).rejects.toThrow('Not signed in');
    await expect(push(carl, [])).rejects.toThrow('Not signed in');
    await expect(pull({ ...ann, session: ben.id })).rejects.toThrow('Not signed in');
  });

  it('refuses a change based on an old version, and tells others about deletions', async () => {
    const dora = await person('dora@example.com');
    const one = await push(dora, [{ s: 'circuits', i: 'x', d: { n: 1 }, b: 0 }]);
    expect(one).toMatchObject({ before: 0, head: 1, done: [{ i: 'x', r: 1 }] });
    expect(await push(dora, [{ s: 'circuits', i: 'x', d: { n: 2 }, b: 0 }])).toMatchObject({ stale: [{ i: 'x' }], done: [], head: 1 });
    expect(await push(dora, [{ s: 'circuits', i: 'x', d: null, b: 1 }])).toMatchObject({ done: [{ r: 2 }] });
    expect(await pull(dora, 1)).toMatchObject({ rows: [{ s: 'circuits', i: 'x', r: 2, d: null }], last: 2, head: 2 });
    expect(await pull(dora, 2)).toMatchObject({ rows: [], last: 2, head: 2 });
  });

  it('limits a record and the whole account, but always lets you make room', async () => {
    const eve = await person('eve@example.com');
    const big = 'x'.repeat(1_100_000);
    expect(await push(eve, [{ s: 'circuits', i: 'x', d: { big }, b: 0 }])).toMatchObject({ refused: [{ i: 'x' }], full: false });
    expect(await push(eve, [{ s: 'media', i: 'x', d: { big }, b: 0 }])).toMatchObject({ done: [{ i: 'x' }] });
    await db.query('update public.user_sync set bytes = 79999999 where user_id = $1', [eve.id]);
    expect(await push(eve, [{ s: 'circuits', i: 'y', d: { a: 1 }, b: 0 }])).toMatchObject({ refused: [{ i: 'y' }], full: true });
    expect(await push(eve, [{ s: 'media', i: 'x', d: null, b: 1 }, { s: 'circuits', i: 'y', d: { a: 1 }, b: 0 }])).toMatchObject({ done: [{ i: 'x' }, { i: 'y' }], refused: [] });
  });

  it('is part of the download, and goes with the account', async () => {
    const [{ r }] = await as<{ r: { records: Record<string, unknown[]> } }>(ann, 'select public.export_my_data() r');
    expect(r.records.circuits).toEqual([{ id: 'c1', data: { name: 'Mine' } }]);
    expect(JSON.stringify(r.records.media)).not.toContain('QUJD');
    const fay = await person('fay@example.com');
    await push(fay, [{ s: 'circuits', i: 'x', d: { a: 1 }, b: 0 }]);
    await db.query('delete from auth.users where id = $1', [fay.id]);
    expect((await db.query('select count(*)::int n from public.user_records where user_id = $1', [fay.id])).rows).toEqual([{ n: 0 }]);
  });

  it('works with the app: two browsers at the same moment end up the same', async () => {
    const gus = await person('gus@example.com');
    const browser = async (n: number) => {
      const c = await connect();
      const remote: Remote = { pull: (a) => pull(gus, a, c), push: (rows) => push(gus, rows, c), file: (id) => file(gus, id, c) };
      const b = new FitnessDB(`pg-${n}`);
      await ensureSeeded(b, n * 1000);
      await ensurePresetCircuits(b, n * 1000);
      return { b, remote };
    };
    const [one, two] = [await browser(1), await browser(2)];
    await one.b.media.add(newMediaAsset(new Blob([new Uint8Array([7, 8])], { type: 'image/png' }), { type: 'own-upload' }));
    await one.b.equipment.update('eq_kettlebell', { available: false });
    await two.b.exercises.update('ex_plank', { isFavorite: true });
    await Promise.all([one, two].map((x) => syncOnce(x.b, gus.id, x.remote)));
    for (const x of [one, two, one]) await syncOnce(x.b, gus.id, x.remote);
    const all = async (b: FitnessDB) => canon([await b.circuits.orderBy('id').toArray(), await b.journeys.orderBy('id').toArray(), await b.folders.orderBy('id').toArray()]);
    expect(await all(two.b)).toBe(await all(one.b));
    expect((await two.b.equipment.get('eq_kettlebell'))!.available).toBe(false);
    expect((await one.b.exercises.get('ex_plank'))!.isFavorite).toBe(true);
    expect([...new Uint8Array(await (await two.b.media.toArray())[0].blob.arrayBuffer())]).toEqual([7, 8]);
    const head = (await pull(gus, 1e9)).head;
    for (const x of [one, two]) await syncOnce(x.b, gus.id, x.remote);
    expect((await pull(gus, 1e9)).head).toBe(head);
  }, 60_000);
});
