// Coach plans (prompt section 8 JSON) → app workouts and calendar days.
import type { Block, Circuit, CircuitExercise, Exercise } from '../types';
import { createBlock, createCircuitExercise, newId } from '../circuit/factory';
import { normalize } from '../search/search';
import { plusDays, weekdayOf } from '../calendar/time';
import type { CoachPlan, PlanBlock, PlanBlockName, PlanExercise, PlanSession } from './types';

// ---------- reading a pasted plan ----------

const BLOCK_NAMES: PlanBlockName[] = ['warm-up', 'main', 'accessory', 'conditioning', 'core', 'cool-down'];
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' ? String(v) : null);
const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? parseFloat(v) : NaN;
  return Number.isFinite(n) ? n : null;
};
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter((s): s is string => !!s) : str(v) ? [str(v)!] : []);

function readExercise(x: unknown): PlanExercise | null {
  const e = x as Record<string, unknown>;
  const name = str(e?.name);
  if (!name) return null;
  return {
    name, library_id: str(e.library_id), sets: num(e.sets), reps: str(e.reps), duration_sec: num(e.duration_sec), distance: str(e.distance),
    intensity: str(e.intensity), rest_sec: num(e.rest_sec), tempo: str(e.tempo), cues: strs(e.cues), regression: str(e.regression), progression: str(e.progression),
  };
}

function readBlock(x: unknown): PlanBlock | null {
  const b = x as Record<string, unknown>;
  const raw = (str(b?.name) ?? 'main').toLowerCase().replace(/[\s_]+/g, '-');
  const name = (BLOCK_NAMES.find((n) => n === raw) ?? (raw.includes('warm') ? 'warm-up' : raw.includes('cool') ? 'cool-down' : 'main')) as PlanBlockName;
  const exercises = (Array.isArray(b?.exercises) ? b.exercises : []).map(readExercise).filter((e): e is PlanExercise => !!e);
  return exercises.length ? { name, exercises } : null;
}

function readSession(x: unknown): PlanSession | null {
  const s = x as Record<string, unknown>;
  if (!s || typeof s !== 'object') return null;
  const intensity = str(s.intensity)?.toLowerCase();
  return {
    day: str(s.day), date: str(s.date), title: str(s.title) ?? 'Coach session', focus: str(s.focus) ?? '',
    duration_min: Math.max(1, Math.round(num(s.duration_min) ?? 45)),
    intensity: intensity === 'low' || intensity === 'high' ? intensity : 'medium',
    blocks: (Array.isArray(s.blocks) ? s.blocks : []).map(readBlock).filter((b): b is PlanBlock => !!b),
  };
}

/**
 * Reads a plan pasted from a chat. Accepts the bare JSON, a ```json fence, or JSON with text
 * around it; missing fields get safe defaults. Returns null when there is no plan in the text.
 */
export function parsePlan(text: string): CoachPlan | null {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)?.[1];
  const src = fenced ?? text;
  const start = src.indexOf('{');
  const end = src.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  let raw: Record<string, unknown>;
  try { raw = JSON.parse(src.slice(start, end + 1)); } catch { return null; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const sessions = (Array.isArray(raw.sessions) ? raw.sessions : []).map(readSession).filter((s): s is PlanSession => !!s);
  const type = raw.type === 'workout' || raw.type === 'weekly_plan' || raw.type === 'message' ? raw.type : sessions.length > 1 ? 'weekly_plan' : sessions.length ? 'workout' : 'message';
  if (!sessions.length && !str(raw.summary)) return null;
  return { type, summary: str(raw.summary) ?? '', assumptions: strs(raw.assumptions), safety_notes: strs(raw.safety_notes), sessions, questions_for_user: strs(raw.questions_for_user) };
}

/** Sessions that have exercises in them (a match or a rest day has none). */
export const trainingSessions = (p: CoachPlan) => p.sessions.filter((s) => s.blocks.some((b) => b.exercises.length));

// ---------- matching exercises ----------

export function exerciseMatcher(library: Exercise[]) {
  const byId = new Map(library.filter((e) => !e.deletedAt).map((e) => [e.id, e]));
  // Names, aliases and their singular forms ("Jumping Jacks" = "Jumping Jack").
  const singular = (s: string) => normalize(s).split(' ').map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)).join(' ');
  const byName = new Map<string, Exercise>();
  for (const e of byId.values()) for (const n of [e.name, ...e.aliases]) for (const k of [normalize(n), singular(n)]) if (!byName.has(k)) byName.set(k, e);
  return (x: Pick<PlanExercise, 'name' | 'library_id'>): Exercise | undefined =>
    (x.library_id ? byId.get(x.library_id) ?? byId.get(`ex_${x.library_id}`) : undefined) ?? byName.get(normalize(x.name)) ?? byName.get(singular(x.name));
}

// ---------- plan session → workout ----------

const firstInt = (s: string | null) => { const m = s ? /\d+/.exec(s) : null; return m ? parseInt(m[0], 10) : undefined; };
const kgIn = (s: string | null) => { const m = s ? /(\d+(?:[.,]\d+)?)\s*kg/i.exec(s) : null; return m ? parseFloat(m[1].replace(',', '.')) : undefined; };

function itemNotes(x: PlanExercise): string | undefined {
  const parts = [
    x.reps && !/^\d+$/.test(x.reps) ? `Reps: ${x.reps}` : null,
    x.distance ? `Distance: ${x.distance}` : null,
    x.intensity, x.tempo ? `Tempo ${x.tempo}` : null,
    ...x.cues.slice(0, 2),
    x.regression ? `Easier: ${x.regression}` : null,
    x.progression ? `Harder: ${x.progression}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : undefined;
}

function item(ex: Exercise, x: PlanExercise): CircuitExercise {
  const timed = x.duration_sec !== null && x.duration_sec > 0;
  const reps = firstInt(x.reps);
  return createCircuitExercise(ex, {
    mode: timed ? 'time' : reps !== undefined ? 'reps' : ex.defaultMode,
    durationSec: timed ? Math.round(x.duration_sec!) : undefined,
    reps,
    weightKg: kgIn(x.intensity),
    splitSides: ex.isUnilateral || /side|each|per leg|per arm/i.test(x.reps ?? ''),
    notes: itemNotes(x),
  });
}

export interface ConvertResult { circuit: Circuit; missing: string[] }

/**
 * One plan session → one workout. Warm-up and cool-down stay one block each. Main and accessory
 * lifts with 2+ sets become straight sets (one block per exercise, rest between sets); conditioning
 * and core become one circuit with the most sets as rounds. Exercises not in the library are
 * listed in `missing` and in the workout description.
 */
export function sessionToCircuit(s: PlanSession, match: (x: PlanExercise) => Exercise | undefined, now = Date.now()): ConvertResult {
  const missing: string[] = [];
  const blocks: Block[] = [];
  const pairs = (b: PlanBlock) => b.exercises.flatMap((x) => { const ex = match(x); if (!ex) { missing.push(x.name); return []; } return [{ ex, x }]; });
  const warm: CircuitExercise[] = [];
  const cool: CircuitExercise[] = [];
  for (const b of s.blocks) {
    const list = pairs(b);
    if (!list.length) continue;
    if (b.name === 'warm-up') { warm.push(...list.map(({ ex, x }) => item(ex, x))); continue; }
    if (b.name === 'cool-down') { cool.push(...list.map(({ ex, x }) => item(ex, x))); continue; }
    if (b.name === 'main' || b.name === 'accessory') {
      let loose: CircuitExercise[] = [];
      const singles = list.filter(({ x }) => Math.round(x.sets ?? 1) < 2).map(({ x }) => x.rest_sec);
      const looseRest = singles.every((r) => r !== null) ? Math.round(Math.min(...singles)) : 30;
      const flush = () => { if (loose.length) blocks.push(createBlock('main', { name: b.name === 'main' ? 'Main' : 'Accessories', rounds: 1, restBetweenExercisesSec: looseRest, restBetweenRoundsSec: 0, exercises: loose })); loose = []; };
      for (const { ex, x } of list) {
        const sets = Math.round(x.sets ?? 1);
        if (sets >= 2) {
          flush();
          blocks.push(createBlock('main', { name: ex.name, rounds: sets, restBetweenExercisesSec: 0, restBetweenRoundsSec: Math.round(x.rest_sec ?? 90), format: { type: 'straightSets', sets }, exercises: [item(ex, x)] }));
        } else loose.push(item(ex, x));
      }
      flush();
      continue;
    }
    const rounds = Math.max(1, ...list.map(({ x }) => Math.round(x.sets ?? 1)));
    const rests = list.map(({ x }) => x.rest_sec).filter((r): r is number => r !== null);
    blocks.push(createBlock('main', {
      name: b.name === 'core' ? 'Core' : 'Conditioning', rounds,
      restBetweenExercisesSec: Math.round(rests.length ? Math.min(...rests) : 15), restBetweenRoundsSec: 60,
      format: { type: 'circuit' }, exercises: list.map(({ ex, x }) => item(ex, x)),
    }));
  }
  const all = [
    ...(warm.length ? [createBlock('warmup', { exercises: warm, restBetweenExercisesSec: 10 })] : []),
    ...blocks,
    ...(cool.length ? [createBlock('cooldown', { exercises: cool, restBetweenExercisesSec: 10 })] : []),
  ];
  const description = [s.focus, missing.length ? `Not in your library, left out: ${missing.join(', ')}` : ''].filter(Boolean).join('\n');
  return {
    missing,
    circuit: {
      id: newId(), name: s.title, description: description || undefined, tags: ['Coach'], isFavorite: false,
      getReadySec: 10, restBetweenBlocksSec: 60, blocks: all.length ? all : [createBlock('main')], createdAt: now, updatedAt: now,
    },
  };
}

// ---------- plan session → calendar day ----------

const DAY_NAMES = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

/** The session's date: its own date if valid, else the next matching weekday from `from` (today counts). */
export function sessionDate(s: Pick<PlanSession, 'date' | 'day'>, from: string): string | null {
  if (s.date && /^\d{4}-\d{2}-\d{2}$/.test(s.date)) return s.date;
  const d = DAY_NAMES.findIndex((n) => s.day?.trim().toLowerCase().startsWith(n));
  if (d < 0) return null;
  return plusDays(from, (d - weekdayOf(from) + 7) % 7);
}
