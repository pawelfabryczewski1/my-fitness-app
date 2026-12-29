// AI coach glue: reads app data for the prompt, saves plans as workouts and calendar days,
// and talks to the coach Edge Function (Gemini free tier).
import { db } from './db';
import { journeysRepo, settingsRepo } from './repositories';
import { calendarSettings, scheduleRepo } from './scheduleRepo';
import { SYNC_URL, newSecret } from './calendarSync';
import { buildCoachContext } from '../domain/coach/context';
import { exerciseMatcher, sessionDate, sessionToCircuit, trainingSessions } from '../domain/coach/plan';
import { weekPlan, type BusyDay, type Links } from '../domain/coach/rules';
import { buildWorkout, type Built } from '../domain/coach/compose';
import { sessionMinutes } from '../domain/coach/edit';
import type { WorkoutRequest } from '../domain/coach/request';
import { defaultProfile, type CoachPlan, type CoachProfile, type PlanSession } from '../domain/coach/types';
import { newEntry } from '../domain/calendar/schedule';
import { isRestDay } from '../domain/calendar/day';
import { workoutRegions } from '../domain/calendar/regions';
import { dateIn, plusDays } from '../domain/calendar/time';
import { isMobilityWorkout } from '../domain/circuit/profile';
import { completed, liveSessions } from '../domain/history/stats';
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

/** Where a coach workout goes. No folder = the "Coach" folder; null = in no folder. */
export interface SaveOptions { name?: string; folderId?: string | null; journeyIds?: string[] }

/** Adds a number when you already have a workout with this name, so two of them can be told apart. */
async function freeName(name: string): Promise<string> {
  const taken = new Set((await db.circuits.toArray()).filter((c) => !c.deletedAt).map((c) => c.name.toLowerCase()));
  let n = 1;
  let out = name;
  while (taken.has(out.toLowerCase())) out = `${name} ${++n}`;
  return out;
}

/** Saves a coach session as a normal workout, in a folder and in the journeys you picked. */
export async function saveCoachSession(s: PlanSession, o: SaveOptions = {}): Promise<{ circuit: Circuit; missing: string[] }> {
  const { circuit, missing } = sessionToCircuit(s, exerciseMatcher(await liveExercises()));
  const saved: Circuit = { ...circuit, name: await freeName(o.name?.trim() || s.title), folderId: o.folderId === null ? undefined : o.folderId ?? await coachFolderId() };
  await db.circuits.add(saved);
  for (const id of o.journeyIds ?? []) await journeysRepo.addWorkouts(id, [saved.id]);
  return { circuit: saved, missing };
}

export interface CalendarResult { added: { date: string; title: string; workoutId: string }[]; skipped: string[]; missing: string[] }

/**
 * "Add to calendar": each training session becomes a saved workout plus a calendar day. A session you
 * saved before (`saved`: position in the plan → workout id) uses that workout instead of a second copy.
 */
export async function addPlanToCalendar(plan: CoachPlan, o: SaveOptions = {}, saved: Record<number, string> = {}): Promise<CalendarResult> {
  const cs = await calendarSettings();
  const todayDate = dateIn(Date.now(), cs.timeZone);
  const match = exerciseMatcher(await liveExercises());
  const result: CalendarResult = { added: [], skipped: [], missing: [] };
  for (const s of trainingSessions(plan)) {
    const date = sessionDate(s, todayDate);
    if (!date || date < todayDate) { result.skipped.push(s.title); continue; }
    const old = await db.circuits.get(saved[plan.sessions.indexOf(s)] ?? '');
    const { circuit, missing } = old && !old.deletedAt ? { circuit: old, missing: [] } : await saveCoachSession(s, o);
    result.missing.push(...missing);
    await scheduleRepo.add([newEntry({ workoutId: circuit.id, journeyId: o.journeyIds?.[0], date, timeZone: cs.timeZone, durationMin: sessionMinutes(s, match), reminderOffsets: cs.defaultReminders, note: s.focus.slice(0, 200) })]);
    result.added.push({ date, title: circuit.name, workoutId: circuit.id });
  }
  result.missing = [...new Set(result.missing)];
  return result;
}

// ---------- building from your data ----------

/** What the coach looks at in your history. Days follow the calendar's time zone. */
async function recentTraining(exercises: Exercise[], day: string, timeZone: string) {
  const exMap = new Map(exercises.map((e) => [e.id, e]));
  const since = (days: number) => plusDays(day, -days);
  const log = liveSessions(await db.sessions.toArray()).filter((s) => completed(s.sets).length).map((s) => ({ s, date: dateIn(s.startedAt, timeZone) }));
  const recent = new Set(log.filter((x) => x.date >= since(3)).flatMap((x) => completed(x.s.sets).map((y) => y.exerciseId)));
  const tired = [...new Set(log.filter((x) => x.date >= since(2) && !isMobilityWorkout(x.s.circuitSnapshot, exMap)).flatMap((x) => workoutRegions(x.s.circuitSnapshot, exMap)))];
  return { exMap, log, recent, tired };
}

/** One workout for a request, from your library, equipment, coach profile and recent training. */
export async function buildFromRequest(request: WorkoutRequest, shuffle = 0, profile?: CoachProfile): Promise<Built> {
  const [library, equipment, available, p, d] = await Promise.all([liveExercises(), db.equipment.toArray(), availableEquipment(), profile ?? coachProfile(), today()]);
  const [links, past] = await Promise.all([exerciseLinks(library), recentTraining(library, d.date, d.timeZone)]);
  const labels = new Map(equipment.map((e) => [e.key, e.label.toLowerCase()]));
  return buildWorkout({ library, available, equipmentLabel: (k) => labels.get(k) ?? k, profile: p, request, seed: `${d.date}:${shuffle}`, links, recent: past.recent, tired: past.tired });
}

/** Seven days from `from`, around what your calendar and history already hold. */
export async function planWeek(profile: CoachProfile, from: string, shuffle = 0): Promise<CoachPlan> {
  const [library, available, d, cs, schedule, circuits] = await Promise.all([liveExercises(), availableEquipment(), today(), calendarSettings(), db.schedule.toArray(), db.circuits.toArray()]);
  const [links, { exMap, log }] = await Promise.all([exerciseLinks(library), recentTraining(library, d.date, d.timeZone)]);
  const byId = new Map(circuits.map((c) => [c.id, c]));
  const onDay = (date: string): BusyDay | undefined => {
    const entries = schedule.filter((e) => !e.deletedAt && e.date === date && (e.status === 'planned' ? date >= d.date : e.status === 'completed'));
    const linked = new Set(entries.map((e) => e.completedSessionId));
    const done = log.filter((x) => x.date === date && !linked.has(x.s.id));
    const workouts = [...entries.flatMap((e) => byId.get(e.workoutId) ?? []), ...done.map((x) => x.s.circuitSnapshot)];
    if (!workouts.length) return undefined;
    // How hard it was, when you rated it; otherwise anything but mobility counts as demanding.
    const rated = log.filter((x) => x.date === date).map((x) => x.s.rpe).filter((r) => r !== undefined);
    return { names: workouts.map((c) => c.name), hard: rated.length ? Math.max(...rated) >= 7 : workouts.some((c) => !isMobilityWorkout(c, exMap)) };
  };
  const dates = Array.from({ length: 7 }, (_, n) => plusDays(from, n));
  const busy = new Map(dates.flatMap((date) => { const b = onDay(date); return b ? [[date, b] as const] : []; }));
  const rest = new Set(dates.filter((date) => isRestDay(date, cs, schedule.filter((e) => !e.deletedAt && e.date === date))));
  const plan = weekPlan(library, available, profile, from, `${from}:${shuffle}`, links, { busy, rest, hardBefore: !!onDay(plusDays(from, -1))?.hard });
  const match = exerciseMatcher(library);
  return { ...plan, sessions: plan.sessions.map((s) => (s.blocks.length ? { ...s, duration_min: sessionMinutes(s, match) } : s)) };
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

// Chat history (localStorage, saved in your account when you are signed in), newest last, at most 60 messages.
const CHAT_KEY = 'coach-chat';
export function loadChat(): ChatMessage[] {
  try { return JSON.parse(localStorage.getItem(CHAT_KEY) ?? '[]'); } catch { return []; }
}
export function saveChat(list: ChatMessage[]) {
  localStorage.setItem(CHAT_KEY, JSON.stringify(list.slice(-60)));
}
