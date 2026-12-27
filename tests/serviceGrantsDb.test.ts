// The Edge Functions' database rights, on a PostgreSQL without Supabase's old default grants.
// Needs LEVELAPP_TEST_PG like accessDb.test.ts; skipped when it is not set.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';

const PG_URL = process.env.LEVELAPP_TEST_PG;
const read = (f: string) => readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8');
// pg_cron and pg_net don't exist here: keep only the part before the scheduling.
const CALENDAR = read('20261215000000_calendar_sync.sql').split('-- Every minute: call send-reminders.')[0];
const COACH = read('20261216000000_coach.sql').split('-- Counts older than 30 days')[0];
const GRANTS = read('20261227000000_service_role_grants.sql');
const STUB = readFileSync(new URL('./fixtures/supabase-stub.sql', import.meta.url), 'utf8');
const HASH = 'a'.repeat(64);

describe.skipIf(!PG_URL)('service role grants', () => {
  let admin: pg.Client;
  let db: pg.Client;
  const dbName = `levelapp_grants_${Date.now()}`;

  async function as(role: string, q: string) {
    await db.query('begin');
    try {
      await db.query(`set local role ${role}`);
      return (await db.query(q)).rows;
    } finally {
      await db.query('rollback');
    }
  }
  const take = `select public.coach_take('${HASH}', 25, 200) as left`;

  beforeAll(async () => {
    admin = new pg.Client({ connectionString: PG_URL });
    await admin.connect();
    await admin.query(`create database ${dbName}`);
    const url = new URL(PG_URL!);
    url.pathname = `/${dbName}`;
    db = new pg.Client({ connectionString: url.toString() });
    await db.connect();
    await db.query(STUB);
    await db.query(CALENDAR);
    await db.query(COACH);
  });
  afterAll(async () => {
    await db?.end();
    await admin?.query(`drop database if exists ${dbName} with (force)`);
    await admin?.end();
  });

  it('refuses the service role before the grants and lets it work after them', async () => {
    await expect(as('service_role', take)).rejects.toThrow('permission denied for function coach_take');
    await expect(as('service_role', 'select id from public.calendar_feeds')).rejects.toThrow('permission denied');

    // Every deploy runs all migrations again, so the result must hold after a second round.
    for (const m of [GRANTS, CALENDAR, COACH, GRANTS]) await db.query(m);

    expect(await as('service_role', take)).toEqual([{ left: 24 }]);
    const rows = await as('service_role', `
      with f as (insert into public.calendar_feeds (secret_hash) values ('${HASH}')
        on conflict (secret_hash) do update set updated_at = now() returning id)
      select id from f`);
    expect(rows).toHaveLength(1);
    await as('service_role', `insert into public.push_jobs (feed_id, fire_at, title, body, url)
      select id, now(), 't', 'b', '/' from public.calendar_feeds`);
    for (const q of ['update public.push_jobs set sent_at = now()', 'delete from public.push_jobs', 'update public.calendar_feeds set push = null', 'delete from public.calendar_feeds']) {
      await as('service_role', q);
    }
  });

  it('still gives the public roles nothing', async () => {
    for (const role of ['anon', 'authenticated']) {
      await expect(as(role, take)).rejects.toThrow('permission denied');
      for (const t of ['calendar_feeds', 'push_jobs', 'coach_usage']) {
        await expect(as(role, `select * from public.${t}`)).rejects.toThrow('permission denied');
      }
    }
  });
});
