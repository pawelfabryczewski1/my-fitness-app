// AI coach glue: reads app data for the prompt, saves plans as workouts and calendar days,
// and talks to the coach Edge Function (Gemini free tier).
import { db } from './db';
import { settingsRepo } from './repositories';
import { calendarSettings, scheduleRepo } from './scheduleRepo';
import { SYNC_URL, newSecret } from './calendarSync';
import { buildCoachContext } from '../domain/coach/context';
import { exerciseMatcher, sessionDate, sessionToCircuit, trainingSessions } from '../domain/coach/plan';
import type { Links } from '../domain/coach/rules';
import { defaultProfile, type CoachPlan, type CoachProfile, type PlanSession } from '../domain/coach/types';
import { newEntry } from '../domain/calendar/schedule';
import { dateIn } from '../domain/calendar/time';
import { fillCoachPrompt, type CoachContext, type CoachTurn, type OutputMode } from '../../supabase/functions/_shared/coachPrompt.ts';
import type { Circuit, Exercise } from '../domain/types';
import { ulid } from 'ulid';

export const COACH_FOLDER = 'Coach';

export async function coachProfile(): Promise<CoachProfile> {
  return (await db.settings.get('settings'))?.coach ?? defaultProfile();
}

export async function saveCoachProfile(p: CoachProfile) {
  await settingsRepo.update({ coach: p });
}

/** Equipment keys ticked as "I have this" (bodyweight always counts). */
export async function availableEquipment(): Promise<Set<string>> {
  const set = new Set((await db.equipment.toArray()).filter((e) => e.available && !e.deletedAt).map((e) => e.key));
  set.add('bodyweight');
  return set;
}

export async function liveExercises(): Promise<Exercise[]> {
  return (await db.exercises.toArray()).filter((e) => !e.deletedAt);
}

/** Easier / harder exercise names from the explainer links (lazy chunk). */
export async function exerciseLinks(exercises: Exercise[]): Promise<Links> {
  const { LINKS } = await import('./seed/explainers/links');
  const names = new Map(exercises.map((e) => [e.id, e.name]));
  return (id) => {
    const own = exercises.find((e) => e.id === id)?.explainer;
    const l = own ?? LINKS[id] ?? {};
    return { regression: l.regressionId ? names.get(l.regressionId) : undefined, progression: l.progressionId ? names.get(l.progressionId) : undefined };
  };
}

export async function today(): Promise<{ date: string; timeZone: string }> {
  const cs = await calendarSettings();
  return { date: dateIn(Date.now(), cs.timeZone), timeZone: cs.timeZone };
}

export async function coachContext(profile?: CoachProfile): Promise<CoachContext> {
  const [p, t, equipment, exercises, sessions, schedule, circuits] = await Promise.all([
    profile ?? coachProfile(), today(), db.equipment.toArray(), liveExercises(), db.sessions.toArray(), db.schedule.toArray(), db.circuits.toArray(),
  ]);
  return buildCoachContext({ profile: p, equipment, exercises, sessions, schedule, circuits, today: t.date, timeZone: t.timeZone });
}

/** Everything to paste into a free Claude or ChatGPT chat: the filled prompt, then the question. */
export async function copyToChatText(question: string, mode: OutputMode): Promise<string> {
  const prompt = fillCoachPrompt(await coachContext(), mode);
  const ask = question.trim() || (mode === 'json' ? 'Plan my next week.' : 'Hi coach, what should I do today?');
  return `${prompt}\n---\nUSER MESSAGE:\n${ask}\n`;
}

// ---------- saving plans ----------

async function coachFolderId(): Promise<string> {
  const found = (await db.folders.toArray()).find((f) => !f.deletedAt && f.name === COACH_FOLDER);
  if (found) return found.id;
  const now = Date.now();
  const id = ulid();
  await db.folders.add({ id, name: COACH_FOLDER, sortOrder: await db.folders.count(), createdAt: now, updatedAt: now });
  return id;
}

/** "Save as workout": a draft in the Coach folder, opened in the builder. */
export async function saveSessionAsWorkout(s: PlanSession): Promise<{ circuit: Circuit; missing: string[] }> {
  const match = exerciseMatcher(await liveExercises());
  const { circuit, missing } = sessionToCircuit(s, match);
  const saved = { ...circuit, folderId: await coachFolderId(), isDraft: true };
  await db.circuits.add(saved);
  return { circuit: saved, missing };
}

export interface CalendarResult { added: { date: string; title: string }[]; skipped: string[]; missing: string[] }

/** "Add to calendar": each training session becomes a saved workout plus a calendar day. */
export async function addPlanToCalendar(plan: CoachPlan): Promise<CalendarResult> {
  const cs = await calendarSettings();
  const todayDate = dateIn(Date.now(), cs.timeZone);
  const match = exerciseMatcher(await liveExercises());
  const folderId = await coachFolderId();
  const result: CalendarResult = { added: [], skipped: [], missing: [] };
  for (const s of trainingSessions(plan)) {
    const date = sessionDate(s, todayDate);
    if (!date || date < todayDate) { result.skipped.push(s.title); continue; }
    const { circuit, missing } = sessionToCircuit(s, match);
    result.missing.push(...missing);
    await db.circuits.add({ ...circuit, folderId });
    await scheduleRepo.add([newEntry({ workoutId: circuit.id, date, timeZone: cs.timeZone, durationMin: s.duration_min || 45, reminderOffsets: cs.defaultReminders, note: s.focus.slice(0, 200) })]);
    result.added.push({ date, title: s.title });
  }
  result.missing = [...new Set(result.missing)];
  return result;
}

// ---------- Gemini chat (Supabase coach function) ----------

export const coachChatConfigured = () => !!SYNC_URL;

export interface ChatMessage { id: string; role: 'user' | 'model'; text: string; at: number; plan?: CoachPlan | null }

export class CoachChatError extends Error {
  code: string;
  constructor(message: string, code: string) { super(message); this.code = code; }
}

export async function coachServerStatus(): Promise<{ available: boolean; perDevice: number; needsCode: boolean } | null> {
  if (!SYNC_URL) return null;
  try {
    const r = await fetch(`${SYNC_URL}/coach`);
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

/** Sends the chat (last 20 turns) to Gemini. json = ask for a plan in the prompt's JSON format. */
export async function askGemini(history: ChatMessage[], mode: OutputMode): Promise<{ text: string; remaining: number }> {
  let p = await coachProfile();
  if (!p.secret) { p = { ...p, secret: newSecret() }; await saveCoachProfile(p); }
  const context = await coachContext(p);
  const messages: CoachTurn[] = history.slice(-20).map((m) => ({ role: m.role, text: m.text.slice(0, 8000) }));
  while (messages.length && messages[0].role !== 'user') messages.shift();
  let res: Response;
  try {
    res = await fetch(`${SYNC_URL}/coach`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.secret}`, ...(p.accessCode ? { 'X-Coach-Code': p.accessCode } : {}) },
      body: JSON.stringify({ mode, context, messages }),
    });
  } catch {
    throw new CoachChatError("Couldn't reach the coach server. Check your connection.", 'offline');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new CoachChatError(data.error ?? `Coach server error ${res.status}`, data.code ?? 'server');
  return { text: data.text, remaining: data.remaining };
}

// Chat history lives on this phone only (localStorage), newest last, at most 60 messages.
const CHAT_KEY = 'coach-chat';
export function loadChat(): ChatMessage[] {
  try { return JSON.parse(localStorage.getItem(CHAT_KEY) ?? '[]'); } catch { return []; }
}
export function saveChat(list: ChatMessage[]) {
  localStorage.setItem(CHAT_KEY, JSON.stringify(list.slice(-60)));
}
