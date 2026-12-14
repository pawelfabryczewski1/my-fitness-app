// Runs every minute (pg_cron + pg_net, see the migration): sends reminders that are due.
import { admin, vapidFromEnv } from '../_shared/http.ts';
import { sendPush } from '../_shared/webpush.ts';

const LATE_MS = 30 * 60_000; // older than this, a reminder is dropped instead of sent late

Deno.serve(async (req) => {
  if (req.headers.get('Authorization') !== `Bearer ${Deno.env.get('CRON_SECRET')}` || !Deno.env.get('CRON_SECRET')) return new Response('forbidden', { status: 403 });
  const vapid = vapidFromEnv();
  if (!vapid) return new Response('vapid keys missing', { status: 500 });
  const db = admin();
  const now = Date.now();
  const { data: jobs, error } = await db.from('push_jobs')
    .select('id, fire_at, title, body, url, start_url, tag, feed:calendar_feeds(id, push)')
    .is('sent_at', null).lte('fire_at', new Date(now).toISOString()).order('fire_at').limit(500);
  if (error) return new Response(error.message, { status: 500 });
  let sent = 0;
  for (const j of jobs ?? []) {
    const feed = j.feed as unknown as { id: string; push: Parameters<typeof sendPush>[0] | null } | null;
    const late = now - new Date(j.fire_at).getTime() > LATE_MS;
    if (feed?.push && !late) {
      try {
        const r = await sendPush(feed.push, { title: j.title, body: j.body, url: j.url, startUrl: j.start_url, tag: j.tag ?? j.id }, vapid);
        if (r.gone) await db.from('calendar_feeds').update({ push: null }).eq('id', feed.id);
        if (r.ok) sent++;
      } catch { /* network hiccup: the job is still marked so it isn't retried late */ }
    }
    await db.from('push_jobs').update({ sent_at: new Date().toISOString() }).eq('id', j.id);
  }
  return new Response(JSON.stringify({ due: jobs?.length ?? 0, sent }), { headers: { 'Content-Type': 'application/json' } });
});
