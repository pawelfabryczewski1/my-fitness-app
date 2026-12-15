// Fills the coach system prompt's {{…}} blocks. Pure TypeScript: used by the app (copy to chat)
// and by the coach Edge Function (Gemini), so both send exactly the same prompt.
import { COACH_SYSTEM_PROMPT } from './coachSystemPrompt.ts';

/** The prompt's context blocks, already written as plain text by the app. */
export interface CoachContext {
  user_profile: string;
  schedule: string;
  equipment: string;
  training_log: string;
  /** Empty = no library: the coach may name any exercise. */
  exercise_library: string;
  /** e.g. "2026-12-15 (Tuesday)" */
  date: string;
}

export type OutputMode = 'text' | 'json';
export const UNITS = 'kg, km';
export const LANGUAGE = 'English';

const orEmpty = (s: string) => (s.trim() ? s.trim() : '(empty)');

/** The whole system prompt with every block filled in. output_mode is stated at the end. */
export function fillCoachPrompt(ctx: CoachContext, mode: OutputMode): string {
  const filled = COACH_SYSTEM_PROMPT
    .replace('{{user_profile}}', orEmpty(ctx.user_profile))
    .replace('{{schedule}}', orEmpty(ctx.schedule))
    .replace('{{equipment}}', orEmpty(ctx.equipment))
    .replace('{{training_log}}', orEmpty(ctx.training_log))
    .replace('{{exercise_library}}', orEmpty(ctx.exercise_library))
    .replace('{{date}} / {{units: kg|lb, km|mi}} / {{language}}', `${ctx.date} / ${UNITS} / ${LANGUAGE}`)
    .replace('({{language}}, {{units}})', `(${LANGUAGE}, ${UNITS})`)
    .replace('{{output_mode}}', 'output_mode');
  return `${filled.trimEnd()}\n\n## Application settings\noutput_mode = "${mode}"\n`;
}

// ---------- request checks (Edge Function) ----------

export const COACH_LIMITS = {
  messages: 40,
  messageChars: 8_000,
  blockChars: 12_000,
  libraryChars: 160_000,
  totalChars: 400_000,
};

export interface CoachTurn { role: 'user' | 'model'; text: string }
export interface CoachRequest { mode: OutputMode; context: CoachContext; messages: CoachTurn[] }

const isStr = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;

/** Returns the request, or a short reason why it is refused. */
export function checkCoachRequest(b: unknown): CoachRequest | string {
  const r = b as CoachRequest;
  if (!r || typeof r !== 'object') return 'bad body';
  if (r.mode !== 'text' && r.mode !== 'json') return 'bad mode';
  const c = r.context;
  if (!c || typeof c !== 'object') return 'missing context';
  for (const k of ['user_profile', 'schedule', 'equipment', 'training_log', 'date'] as const) if (!isStr(c[k], COACH_LIMITS.blockChars)) return `bad ${k}`;
  if (!isStr(c.exercise_library, COACH_LIMITS.libraryChars)) return 'library too long';
  if (!Array.isArray(r.messages) || r.messages.length < 1 || r.messages.length > COACH_LIMITS.messages) return 'bad messages';
  if (!r.messages.every((m) => (m?.role === 'user' || m?.role === 'model') && isStr(m.text, COACH_LIMITS.messageChars) && m.text.trim())) return 'bad message';
  if (r.messages[r.messages.length - 1].role !== 'user') return 'last message must be yours';
  const total = JSON.stringify(r).length;
  if (total > COACH_LIMITS.totalChars) return 'too long';
  return { mode: r.mode, context: { user_profile: c.user_profile, schedule: c.schedule, equipment: c.equipment, training_log: c.training_log, exercise_library: c.exercise_library, date: c.date }, messages: r.messages.map((m) => ({ role: m.role, text: m.text })) };
}
