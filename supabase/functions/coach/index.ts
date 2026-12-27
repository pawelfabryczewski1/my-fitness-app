// AI coach chat through Google Gemini's free tier. The Gemini key is a Supabase secret and never
// reaches the phone. The app sends its context blocks and the chat; this function adds the
// system prompt (the same text the app uses for "copy to chat"), so the key can't be used for
// anything but coaching. Authenticated by the phone's coach secret; only its hash is stored.
//   GET  → { available, perDevice }   (is a key set?)
//   POST → { text, remaining } or { error, code }
// Secrets: GEMINI_API_KEY (required), GEMINI_MODEL, COACH_DAILY_LIMIT, COACH_GLOBAL_DAILY_LIMIT, COACH_ACCESS_CODE.
import { admin, bearer, cors, json, logDbError } from '../_shared/http.ts';
import { hashSecret } from '../_shared/webpush.ts';
import { checkCoachRequest, fillCoachPrompt } from '../_shared/coachPrompt.ts';

const API = 'https://generativelanguage.googleapis.com/v1beta/models';
const num = (name: string, fallback: number) => {
  const n = Number(Deno.env.get(name));
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
};

interface GeminiReply {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string };
}

async function callGemini(key: string, model: string, body: Record<string, unknown>) {
  const res = await fetch(`${API}/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as GeminiReply;
  return { status: res.status, data };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  const key = Deno.env.get('GEMINI_API_KEY') ?? '';
  const perDevice = num('COACH_DAILY_LIMIT', 25);
  if (req.method === 'GET') return json(req, { available: !!key, perDevice, needsCode: !!Deno.env.get('COACH_ACCESS_CODE') });
  if (req.method !== 'POST') return json(req, { error: 'method not allowed' }, 405);
  if (!key) return json(req, { error: 'The coach chat is not set up on the server yet.', code: 'no_key' }, 503);

  const secret = bearer(req);
  if (!secret) return json(req, { error: 'missing or malformed secret', code: 'auth' }, 401);
  const code = Deno.env.get('COACH_ACCESS_CODE');
  if (code && req.headers.get('X-Coach-Code') !== code) return json(req, { error: 'Enter the coach access code in the coach settings.', code: 'access_code' }, 403);

  if (Number(req.headers.get('Content-Length') ?? 0) > 600_000) return json(req, { error: 'too large' }, 413);
  let body: unknown;
  try { body = await req.json(); } catch { return json(req, { error: 'bad json' }, 400); }
  const r = checkCoachRequest(body);
  if (typeof r === 'string') return json(req, { error: r, code: 'bad_request' }, 400);

  // Daily caps: per phone and for the whole project (keeps you inside Gemini's free quota).
  const hash = await hashSecret(secret);
  const { data: left, error: capErr } = await admin().rpc('coach_take', { p_hash: hash, p_limit: perDevice, p_global: num('COACH_GLOBAL_DAILY_LIMIT', 200) });
  if (capErr) {
    logDbError('coach_take', capErr);
    return json(req, { error: 'The coach could not check today\'s message count. This is a server problem, not your limit. Try again later, or use "Copy to chat".', code: 'server' }, 500);
  }
  if (left === -1) return json(req, { error: `That's today's ${perDevice} coach messages on this phone. More tomorrow, or use "Copy to chat".`, code: 'device_limit' }, 429);
  if (left === -2) return json(req, { error: 'The coach has used today\'s free messages. Try again tomorrow, or use "Copy to chat".', code: 'global_limit' }, 429);

  const model = Deno.env.get('GEMINI_MODEL') || 'gemini-3.5-flash';
  const request: Record<string, unknown> = {
    system_instruction: { parts: [{ text: fillCoachPrompt(r.context, r.mode) }] },
    contents: r.messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
  };
  let out = await callGemini(key, model, r.mode === 'json' ? { ...request, generationConfig: { responseMimeType: 'application/json' } } : request);
  // If this model or API version doesn't take the JSON setting, ask again without it: the prompt already asks for JSON only.
  if (out.status === 400 && r.mode === 'json') out = await callGemini(key, model, request);

  if (out.status === 429) return json(req, { error: 'Gemini\'s free quota is used up for now. Try again later, or use "Copy to chat".', code: 'quota' }, 429);
  if (out.status >= 400) return json(req, { error: `Gemini said: ${out.data.error?.message ?? out.status}`, code: 'upstream' }, 502);
  if (out.data.promptFeedback?.blockReason) return json(req, { error: 'Gemini declined to answer that one. Try rewording it.', code: 'blocked' }, 422);
  const text = (out.data.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim();
  if (!text) return json(req, { error: 'Gemini sent an empty answer. Try again.', code: 'empty' }, 502);
  return json(req, { text, remaining: left, model });
});
