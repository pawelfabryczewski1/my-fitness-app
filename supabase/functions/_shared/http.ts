// Small helpers shared by the LevelApp Edge Functions.
import { createClient } from 'jsr:@supabase/supabase-js@2';

/** Service-role client: the tables have RLS on and no policies, so only these functions can read them. */
export const admin = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

/** CORS for the app's origin(s) from ALLOWED_ORIGINS (comma separated); '*' when unset. */
export function cors(req: Request): Record<string, string> {
  const allowed = (Deno.env.get('ALLOWED_ORIGINS') ?? '*').split(',').map((s) => s.trim()).filter(Boolean);
  const origin = req.headers.get('Origin') ?? '';
  const allow = allowed.includes('*') ? '*' : allowed.includes(origin) ? origin : allowed[0] ?? '';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, content-type, x-client-info, apikey, x-coach-code',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } });

/** Writes a database error to the function's log (Supabase → Edge Functions → Logs). The app only gets a general message. */
export const logDbError = (what: string, e: { code?: string; message?: string } | null) =>
  console.error(`${what}: ${e?.code || 'no code'} ${e?.message ?? 'no message'}`);

/** The feed secret from "Authorization: Bearer <secret>". At least 32 characters (the app sends 43). */
export function bearer(req: Request): string | null {
  const m = /^Bearer\s+([A-Za-z0-9_-]{32,128})$/.exec(req.headers.get('Authorization') ?? '');
  return m ? m[1] : null;
}

export function vapidFromEnv() {
  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject: Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@example.com' };
}
