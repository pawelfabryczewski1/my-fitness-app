// The app sends its whole upcoming schedule here (already formatted as iCalendar) plus the
// reminder times for push. Authenticated by the feed secret; the server stores only its hash.
//   GET     → { vapidPublicKey }
//   PUT     → store { ics, jobs, push?, privacy }
//   POST    → { test: true } sends a test notification
//   DELETE  → forget this feed (link stops working)
import { admin, bearer, cors, json, logDbError, vapidFromEnv } from '../_shared/http.ts';
import { hashSecret, sendPush, type PushSubscriptionJSON } from '../_shared/webpush.ts';

const MAX_ICS = 1_000_000;
const MAX_JOBS = 2000;

interface Job { fireAt: number; title: string; body: string; url: string; startUrl?: string; tag?: string }
interface Upload { ics: string; jobs: Job[]; push?: PushSubscriptionJSON | null; privacy?: 'full' | 'minimal' }

const str = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;
const isSub = (s: unknown): s is PushSubscriptionJSON => {
  const x = s as PushSubscriptionJSON;
  return !!x && str(x.endpoint, 1000) && x.endpoint.startsWith('https://') && !!x.keys && str(x.keys.p256dh, 200) && str(x.keys.auth, 100);
};
function valid(b: unknown): b is Upload {
  const u = b as Upload;
  if (!u || !str(u.ics, MAX_ICS) || !u.ics.startsWith('BEGIN:VCALENDAR') || !Array.isArray(u.jobs) || u.jobs.length > MAX_JOBS) return false;
  if (u.push !== undefined && u.push !== null && !isSub(u.push)) return false;
  return u.jobs.every((j) => Number.isFinite(j.fireAt) && str(j.title, 200) && str(j.body, 500) && str(j.url, 500) && (j.startUrl === undefined || str(j.startUrl, 500)));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  if (req.method === 'GET') return json(req, { vapidPublicKey: vapidFromEnv()?.publicKey ?? null });
  const secret = bearer(req);
  if (!secret) return json(req, { error: 'missing or malformed secret' }, 401);
  const hash = await hashSecret(secret);
  const db = admin();

  if (req.method === 'DELETE') {
    const { error } = await db.from('calendar_feeds').delete().eq('secret_hash', hash);
    if (error) {
      logDbError('calendar-sync delete', error);
      return json(req, { error: 'delete failed' }, 500);
    }
    return json(req, { ok: true });
  }

  if (req.method === 'POST') {
    const vapid = vapidFromEnv();
    const { data: feed, error } = await db.from('calendar_feeds').select('id, push').eq('secret_hash', hash).maybeSingle();
    if (error) {
      logDbError('calendar-sync read', error);
      return json(req, { error: 'read failed' }, 500);
    }
    if (!vapid || !feed?.push) return json(req, { error: 'push not set up' }, 409);
    const r = await sendPush(feed.push, { title: 'LevelApp', body: 'Push reminders work on this phone.', url: '/calendar', tag: 'levelapp-test' }, vapid, 300);
    if (r.gone) await db.from('calendar_feeds').update({ push: null }).eq('id', feed.id);
    return json(req, { ok: r.ok, status: r.status }, r.ok ? 200 : 502);
  }

  if (req.method !== 'PUT') return json(req, { error: 'method not allowed' }, 405);
  const len = Number(req.headers.get('Content-Length') ?? 0);
  if (len > MAX_ICS * 2) return json(req, { error: 'too large' }, 413);
  let body: unknown;
  try { body = await req.json(); } catch { return json(req, { error: 'bad json' }, 400); }
  if (!valid(body)) return json(req, { error: 'invalid upload' }, 400);

  const row: Record<string, unknown> = { secret_hash: hash, ics: body.ics, privacy: body.privacy === 'minimal' ? 'minimal' : 'full', updated_at: new Date().toISOString() };
  if (body.push !== undefined) row.push = body.push;
  const { data: feed, error } = await db.from('calendar_feeds').upsert(row, { onConflict: 'secret_hash' }).select('id').single();
  if (error || !feed) {
    logDbError('calendar-sync store', error);
    return json(req, { error: 'store failed' }, 500);
  }

  // Replace every reminder that hasn't gone out yet.
  const { error: clearErr } = await db.from('push_jobs').delete().eq('feed_id', feed.id).is('sent_at', null);
  if (clearErr) {
    logDbError('calendar-sync clear reminders', clearErr);
    return json(req, { error: 'store jobs failed' }, 500);
  }
  const now = Date.now();
  const jobs = body.jobs.filter((j) => j.fireAt > now).map((j) => ({
    feed_id: feed.id, fire_at: new Date(j.fireAt).toISOString(), title: j.title, body: j.body, url: j.url, start_url: j.startUrl ?? null, tag: j.tag ?? null,
  }));
  for (let i = 0; i < jobs.length; i += 500) {
    const { error: e } = await db.from('push_jobs').insert(jobs.slice(i, i + 500));
    if (e) {
      logDbError('calendar-sync store reminders', e);
      return json(req, { error: 'store jobs failed' }, 500);
    }
  }
  return json(req, { ok: true, jobs: jobs.length });
});
