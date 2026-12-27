// The subscription feed that Google, Apple and Outlook Calendar poll:
//   GET /functions/v1/calendar-feed/<secret>.ics
// No login (calendar apps can't send one): the long random secret in the path is the key.
import { admin, logDbError } from '../_shared/http.ts';
import { hashSecret } from '../_shared/webpush.ts';

Deno.serve(async (req) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('method not allowed', { status: 405 });
  const last = new URL(req.url).pathname.split('/').pop() ?? '';
  const secret = last.replace(/\.ics$/i, '');
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(secret)) return new Response('not found', { status: 404 });
  const { data, error } = await admin().from('calendar_feeds').select('ics, updated_at').eq('secret_hash', await hashSecret(secret)).maybeSingle();
  // A database problem is not a reset link: 503 makes calendar apps keep the calendar and try again.
  if (error) {
    logDbError('calendar-feed read', error);
    return new Response('temporarily unavailable', { status: 503, headers: { 'Retry-After': '3600' } });
  }
  // 410 tells calendar apps the link was reset or turned off.
  if (!data) return new Response('this calendar link was reset or turned off', { status: 410 });
  return new Response(req.method === 'HEAD' ? null : data.ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="levelapp.ics"',
      'Cache-Control': 'private, max-age=300',
      'Last-Modified': new Date(data.updated_at).toUTCString(),
      'X-Robots-Tag': 'noindex',
    },
  });
});
