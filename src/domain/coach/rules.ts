// Rule-based coach: no AI, no network. Turns the coach prompt's rules into code:
// levels (section 4–5), session structure and defaults (6.2), high-low and match-day logic (6.4),
// readiness changes (7) and the safety rules (3). Output is the same plan format the AI coach uses.
import { isRun } from '../running/pace';
import type { Exercise } from '../types';
import { plusDays, weekdayOf } from '../calendar/time';
import { WEEKDAYS } from './context';
import { careOf, clashes, needsDoctor } from './safety';
import { coachLevel, type CoachGoal, type CoachLevel, type CoachPlan, type CoachProfile, type Commitment, type PlanBlock, type PlanBlockName, type PlanExercise, type PlanSession, type Readiness } from './types';

// ---------- movement patterns ----------

export type Pattern =
  | 'power' | 'squat' | 'hinge' | 'lunge' | 'hpush' | 'hpull' | 'vpush' | 'vpull' | 'carry'
  | 'antiExt' | 'antiRot' | 'antiLat' | 'conditioning' | 'warmup' | 'mobility';

const RULES: [Pattern, RegExp][] = [
  ['carry', /carry|farmer|suitcase walk|waiter walk/],
  ['antiLat', /side plank|copenhagen/],
  ['antiRot', /pallof|bird dog|renegade|shoulder tap|anti-rotation/],
  ['antiExt', /plank|dead bug|ab wheel|rollout|hollow|body saw|stir the pot/],
  ['power', /jump|bound|slam|throw|\bhops?\b|clean|snatch|jerk|toss/],
  ['lunge', /lunge|split squat|step-up|step up|pistol|single-leg squat|skater squat/],
  ['squat', /squat|leg press|wall sit/],
  ['hinge', /deadlift|\brdl\b|good morning|swing|hip thrust|glute bridge|nordic|back extension|hamstring curl/],
  ['vpull', /pull-up|pullup|chin-up|pulldown|pull-down/],
  ['hpull', /\brows?\b|face pull|pull-apart|inverted/],
  ['vpush', /overhead press|shoulder press|pike push|push press|military|arnold|handstand push/],
  ['hpush', /push-up|pushup|bench press|chest press|floor press|\bdips?\b/],
];

/** Movement patterns of an exercise, from its name and tags. Stretches only count as mobility. */
export function patternsOf(e: Exercise): Pattern[] {
  const name = e.name.toLowerCase();
  const tags = new Set(e.categoryKeys);
  const out: Pattern[] = [];
  const stretch = tags.has('stretches') || /stretch|foam roll/.test(name);
  if (tags.has('warmup')) out.push('warmup');
  if (stretch || tags.has('mobility') || tags.has('cooldown')) out.push('mobility');
  if (stretch) return out;
  if ((tags.has('cardio') || tags.has('hiit') || tags.has('cardioMoves')) && !tags.has('stretches')) out.push('conditioning');
  const hit = RULES.find(([, r]) => r.test(name));
  if (hit && !(tags.has('isometric') && !['antiExt', 'antiRot', 'antiLat', 'carry'].includes(hit[0]))) out.push(hit[0]);
  return out;
}

// ---------- seeded choice ----------

export function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

export const LEVEL_RANK: Record<CoachLevel, number> = { beginner: 0, intermediate: 1, advanced: 2 };

export interface Pool {
  byPattern: Map<Pattern, Exercise[]>;
  level: CoachLevel;
  goal: CoachGoal;
  rand: () => number;
  used: Set<string>;
}

/** Exercises the person can do (equipment, level, dislikes), grouped by pattern. */
export function makePool(library: Exercise[], available: Set<string>, profile: CoachProfile, seed: string): Pool {
  const level = coachLevel(profile);
  const dislikes = (profile.dislikes ?? '').toLowerCase().split(/[,;\n]/).map((s) => s.trim()).filter((s) => s.length > 2);
  const care = careOf(profile);
  const byPattern = new Map<Pattern, Exercise[]>();
  for (const e of library) {
    if (e.deletedAt || !e.equipmentKeys.every((k) => available.has(k))) continue;
    if (LEVEL_RANK[e.difficulty] > LEVEL_RANK[level]) continue;
    if (isRun(e)) continue; // needs a road or a treadmill, and more than the half minute a circuit gives
    const name = e.name.toLowerCase();
    if (dislikes.some((d) => name.includes(d)) || clashes(e, care)) continue;
    for (const p of patternsOf(e)) byPattern.set(p, [...(byPattern.get(p) ?? []), e]);
  }
  for (const list of byPattern.values()) list.sort((a, b) => a.id.localeCompare(b.id));
  return { byPattern, level, goal: profile.goal, rand: rng(seed), used: new Set() };
}

function pick(pool: Pool, pattern: Pattern, role: Role): Exercise | undefined {
  const list = (pool.byPattern.get(pattern) ?? []).filter((e) => !pool.used.has(e.id));
  if (!list.length) return undefined;
  const loaded = (e: Exercise) => !e.equipmentKeys.every((k) => k === 'bodyweight');
  const score = (e: Exercise) =>
    (e.isFavorite ? 3 : 0)
    + (role === 'main' && (e.categoryKeys.includes('strength') || e.categoryKeys.includes('hypertrophy')) ? 2 : 0)
    + (role === 'main' && pool.level !== 'beginner' && loaded(e) ? 1.5 : 0)
    + (e.difficulty === pool.level ? 1 : 0)
    + pool.rand() * 2.5;
  const best = list.map((e) => ({ e, s: score(e) })).sort((a, b) => b.s - a.s)[0].e;
  pool.used.add(best.id);
  return best;
}

// ---------- prescriptions (section 6.2 defaults) ----------

export type Role = 'warmup' | 'power' | 'main' | 'accessory' | 'core' | 'conditioning' | 'mobility';
export interface Rx { sets: number; reps: string | null; duration: number | null; intensity: string | null; rest: number }

const MAIN_RX: Record<'strength' | 'muscle' | 'sport' | 'endurance' | 'general', Record<CoachLevel, [number, string, string, number]>> = {
  strength: { beginner: [3, '8', 'RPE 6–7 (3–4 reps left)', 90], intermediate: [4, '5', 'RPE 7–8', 150], advanced: [5, '3', 'RPE 8 (≈85% 1RM)', 180] },
  muscle: { beginner: [3, '10–12', 'RIR 3', 75], intermediate: [3, '8–10', 'RIR 2', 90], advanced: [4, '6–10', 'RIR 1–2', 90] },
  sport: { beginner: [3, '8', 'RPE 6–7', 90], intermediate: [3, '5', 'RPE 7–8', 120], advanced: [4, '3–5', 'RPE 8', 150] },
  endurance: { beginner: [2, '15', 'RPE 6', 45], intermediate: [3, '15', 'RPE 7', 45], advanced: [3, '15–20', 'RPE 7', 45] },
  general: { beginner: [2, '10', 'RPE 6–7', 60], intermediate: [3, '10', 'RPE 7', 60], advanced: [3, '8–10', 'RPE 7–8', 75] },
};
const goalRx = (g: CoachGoal) => (g === 'strength' || g === 'muscle' || g === 'sport' || g === 'endurance' ? g : 'general');

export function rx(role: Role, e: Exercise, goal: CoachGoal, level: CoachLevel): Rx {
  const side = e.isUnilateral ? '/side' : '';
  const timed = e.defaultMode === 'time';
  switch (role) {
    case 'warmup': return { sets: 1, reps: null, duration: 40, intensity: 'easy', rest: 10 };
    case 'mobility': return { sets: 1, reps: null, duration: 45, intensity: 'gentle, no pain', rest: 10 };
    case 'power': return { sets: level === 'beginner' ? 2 : 3, reps: `3${side}`, duration: null, intensity: 'max intent, stop before you slow down', rest: 90 };
    case 'core': return timed ? { sets: level === 'beginner' ? 2 : 3, reps: null, duration: level === 'beginner' ? 30 : 40, intensity: 'controlled', rest: 30 } : { sets: level === 'beginner' ? 2 : 3, reps: `10${side}`, duration: null, intensity: 'controlled', rest: 30 };
    case 'conditioning': return { sets: 1, reps: null, duration: level === 'beginner' ? 30 : 40, intensity: level === 'beginner' ? 'RPE 6–7' : 'RPE 7–8', rest: level === 'beginner' ? 30 : 20 };
    case 'accessory': {
      if (timed) return { sets: 2, reps: null, duration: 30, intensity: 'RIR 2', rest: 45 };
      return level === 'beginner' ? { sets: 2, reps: `12${side}`, duration: null, intensity: 'RIR 3', rest: 60 } : { sets: 3, reps: `10–12${side}`, duration: null, intensity: 'RIR 2', rest: 60 };
    }
    case 'main': {
      const [sets, reps, intensity, rest] = MAIN_RX[goalRx(goal)][level];
      if (timed) return { sets, reps: null, duration: 30, intensity, rest: Math.min(rest, 90) };
      return { sets, reps: `${reps}${side}`, duration: null, intensity, rest };
    }
  }
}

/** Rough seconds for one exercise: reps count 3 s each (D14), one-sided work doubles. */
function seconds(x: PlanExercise, unilateral: boolean): number {
  const reps = x.reps ? parseInt(/\d+/.exec(x.reps)?.[0] ?? '10', 10) : 0;
  const work = (x.duration_sec ?? reps * 3) * (unilateral ? 2 : 1);
  return (x.sets ?? 1) * (work + (x.rest_sec ?? 0));
}

export function toPlanExercise(e: Exercise, r: Rx, links: Links): PlanExercise {
  const easier = links(e.id).regression;
  const harder = links(e.id).progression;
  return {
    name: e.name, library_id: e.id, sets: r.sets, reps: r.reps, duration_sec: r.duration, distance: null, intensity: r.intensity,
    rest_sec: r.rest, tempo: null, cues: e.formCues.slice(0, 2), regression: easier ?? null, progression: harder ?? null,
  };
}

/** Easier / harder exercise names, e.g. from the explainer links. */
export type Links = (id: string) => { regression?: string; progression?: string };
export const noLinks: Links = () => ({});

// ---------- sessions ----------

export type SessionKind = 'fullBodyA' | 'fullBodyB' | 'upper' | 'lower' | 'upperCore' | 'conditioning' | 'recovery' | 'activation' | 'mobility';

type Slot = [Pattern, Role, PlanBlockName];
const SLOTS: Record<SessionKind, Slot[]> = {
  fullBodyA: [['squat', 'main', 'main'], ['hpush', 'main', 'main'], ['hinge', 'main', 'main'], ['hpull', 'accessory', 'accessory'], ['lunge', 'accessory', 'accessory'], ['vpush', 'accessory', 'accessory'], ['antiExt', 'core', 'core'], ['carry', 'accessory', 'accessory']],
  fullBodyB: [['hinge', 'main', 'main'], ['vpull', 'main', 'main'], ['lunge', 'main', 'main'], ['vpush', 'accessory', 'accessory'], ['hpull', 'accessory', 'accessory'], ['squat', 'accessory', 'accessory'], ['antiRot', 'core', 'core'], ['antiLat', 'core', 'core']],
  upper: [['hpush', 'main', 'main'], ['hpull', 'main', 'main'], ['vpush', 'accessory', 'accessory'], ['vpull', 'accessory', 'accessory'], ['antiRot', 'core', 'core'], ['antiLat', 'core', 'core']],
  lower: [['squat', 'main', 'main'], ['hinge', 'main', 'main'], ['lunge', 'accessory', 'accessory'], ['antiExt', 'core', 'core'], ['carry', 'accessory', 'accessory']],
  upperCore: [['hpush', 'main', 'main'], ['hpull', 'main', 'main'], ['vpush', 'accessory', 'accessory'], ['antiRot', 'core', 'core'], ['antiExt', 'core', 'core']],
  conditioning: [['conditioning', 'conditioning', 'conditioning'], ['conditioning', 'conditioning', 'conditioning'], ['conditioning', 'conditioning', 'conditioning'], ['conditioning', 'conditioning', 'conditioning'], ['conditioning', 'conditioning', 'conditioning'], ['antiExt', 'core', 'core']],
  recovery: [['mobility', 'mobility', 'main'], ['mobility', 'mobility', 'main'], ['mobility', 'mobility', 'main'], ['mobility', 'mobility', 'main'], ['mobility', 'mobility', 'main'], ['mobility', 'mobility', 'main'], ['antiRot', 'core', 'core']],
  activation: [['warmup', 'warmup', 'warm-up'], ['warmup', 'warmup', 'warm-up'], ['warmup', 'warmup', 'warm-up'], ['power', 'power', 'main'], ['power', 'power', 'main'], ['antiExt', 'core', 'core']],
  mobility: Array.from({ length: 9 }, (): Slot => ['mobility', 'mobility', 'main']),
};

export const KIND_TITLE: Record<SessionKind, string> = {
  fullBodyA: 'Full body A', fullBodyB: 'Full body B', upper: 'Upper body strength', lower: 'Lower body strength',
  upperCore: 'Upper body + core', conditioning: 'Conditioning intervals', recovery: 'Active recovery', activation: 'Activation', mobility: 'Mobility',
};
export const KIND_INTENSITY: Record<SessionKind, PlanSession['intensity']> = {
  fullBodyA: 'high', fullBodyB: 'high', upper: 'high', lower: 'high', upperCore: 'medium', conditioning: 'high', recovery: 'low', activation: 'low', mobility: 'low',
};
const STRENGTH_KINDS: SessionKind[] = ['fullBodyA', 'fullBodyB', 'upper', 'lower', 'upperCore'];

export interface SessionOptions {
  kind: SessionKind;
  minutes: number;
  readiness?: Readiness;
  /** Short power work first (sport goal, fresh legs). */
  power?: boolean;
  /** A moderate day next to a demanding one: fewer sets, easier effort. */
  light?: boolean;
  why?: string;
  date?: string | null;
  day?: string | null;
}

export interface Safety { underage: boolean; flagged: boolean; redFlag: boolean }
export function safetyOf(p: CoachProfile): Safety {
  const flags = p.screen?.flags ?? [];
  return { underage: /under\s*18|<\s*18/i.test(p.ageRange ?? ''), flagged: flags.length > 0, redFlag: needsDoctor(p) };
}

/** Builds one session from the person's library, fitted to the minutes (accessories go first). */
export function buildSession(pool: Pool, o: SessionOptions, safety: Safety, links: Links = noLinks): PlanSession {
  let kind = o.kind;
  const readiness = o.readiness ?? 'normal';
  if (readiness === 'pain') kind = 'mobility';
  const easier = readiness === 'tired' || readiness === 'sore';
  const minutes = Math.max(10, o.minutes);
  const budget = minutes * 60;
  const blocks = new Map<PlanBlockName, PlanExercise[]>();
  const add = (b: PlanBlockName, x: PlanExercise) => blocks.set(b, [...(blocks.get(b) ?? []), x]);
  let used = 0;
  const byId = new Map<string, Exercise>();

  // Warm-up first (activation is all warm-up and power).
  if (kind !== 'activation') {
    for (let i = 0; i < (minutes < 25 ? 2 : 3); i++) {
      const e = pick(pool, 'warmup', 'warmup') ?? pick(pool, 'mobility', 'warmup');
      if (!e) break;
      const x = toPlanExercise(e, rx('warmup', e, pool.goal, pool.level), links);
      add('warm-up', x); used += seconds(x, e.isUnilateral); byId.set(e.id, e);
    }
  }

  const slots: Slot[] = [...SLOTS[kind]];
  const allowPower = (o.power || kind === 'activation') && !easier && !safety.flagged && !(safety.underage && pool.level === 'beginner');
  if (o.power && allowPower && kind !== 'activation') slots.unshift(['power', 'power', 'main']);
  const gentle = kind === 'mobility' || kind === 'recovery';
  const maxMain = gentle ? Math.max(8, Math.round(minutes / 1.4)) : easier ? 5 : pool.level === 'beginner' ? 6 : 8;
  // Time left after the planned pieces: more mobility, or more accessory work for the same areas.
  if (gentle) while (slots.length < maxMain) slots.push(['mobility', 'mobility', 'main']);
  else if (kind !== 'activation' && kind !== 'conditioning') slots.push(...SLOTS[kind].filter(([, role]) => role !== 'core').map(([p]): Slot => [p, 'accessory', 'accessory']));
  let count = 0;
  for (const [pattern, role, block] of slots) {
    if (role === 'power' && !allowPower) continue;
    if (count >= maxMain) break;
    const e = pick(pool, pattern, role);
    if (!e) continue;
    let r = rx(role, e, pool.goal, pool.level);
    if (safety.flagged || safety.underage) r = { ...r, intensity: role === 'main' || role === 'accessory' ? 'RPE 6–7, smooth technique' : r.intensity };
    if (easier && r.sets > 1) r = { ...r, sets: Math.max(1, Math.round(r.sets * 0.6)), intensity: r.intensity ? `${r.intensity}, 1–2 RPE easier today` : '1–2 RPE easier today' };
    if (o.light && !easier) r = { ...r, sets: r.sets > 1 ? Math.max(2, Math.round(r.sets * 0.6)) : r.sets, intensity: role === 'main' || role === 'accessory' ? 'RPE 6–7, 3–4 reps left' : r.intensity };
    const x = toPlanExercise(e, r, links);
    const cost = seconds(x, e.isUnilateral);
    // Always keep the first two main pieces; after that, stop when the time is used.
    if (count >= 2 && used + cost > budget * 0.9) continue;
    add(block, x); used += cost; count++; byId.set(e.id, e);
  }
  if (readiness === 'great') {
    const first = blocks.get('main')?.find((x) => (x.sets ?? 0) >= 2);
    if (first) first.intensity = `${first.intensity ?? ''}${first.intensity ? '; ' : ''}feeling great: one extra set allowed if it moves well`;
  }

  // Conditioning: repeat the circuit to fill the time.
  const cond = blocks.get('conditioning');
  if (cond?.length) {
    const round = cond.reduce((s, x) => s + (x.duration_sec ?? 30) + (x.rest_sec ?? 20), 0);
    const left = budget - (used - cond.reduce((s, x) => s + seconds(x, false), 0));
    const rounds = Math.max(2, Math.min(easier ? 3 : 5, Math.floor(left / (round + 60))));
    for (const x of cond) x.sets = easier ? Math.max(2, rounds - 1) : rounds;
    used += round * (rounds - 1);
  }

  // Cool-down if there is room.
  if (kind !== 'mobility' && kind !== 'recovery' && budget - used >= 150) {
    for (let i = 0; i < 2; i++) {
      const e = pick(pool, 'mobility', 'mobility');
      if (!e) break;
      add('cool-down', toPlanExercise(e, rx('mobility', e, pool.goal, pool.level), links));
      used += 55;
    }
  }

  const order: PlanBlockName[] = ['warm-up', 'main', 'accessory', 'conditioning', 'core', 'cool-down'];
  const planBlocks: PlanBlock[] = order.filter((n) => blocks.get(n)?.length).map((n) => ({ name: n, exercises: blocks.get(n)! }));
  const intensity = readiness === 'pain' || easier ? 'low' : o.light && KIND_INTENSITY[kind] === 'high' ? 'medium' : KIND_INTENSITY[kind];
  const focus = [
    o.why,
    readiness === 'pain' ? 'Pain today: pain-free mobility only. Skip anything that hurts.' : '',
    easier ? 'Tired or sore today: about 40% less volume and 1–2 RPE easier.' : '',
  ].filter(Boolean).join(' ');
  return {
    day: o.day ?? null, date: o.date ?? null, title: KIND_TITLE[kind], focus,
    duration_min: Math.max(10, Math.round(Math.min(used, budget * 1.1) / 60)), intensity, blocks: planBlocks,
  };
}

// ---------- notes shared by all plans ----------

export function safetyNotes(p: CoachProfile, s: Safety): string[] {
  const notes: string[] = [];
  if (!p.screen) notes.push('Answer the short safety screen in your coach profile before your first plan.');
  if (s.flagged) notes.push('You answered yes on the safety screen: get medical clearance before raising the intensity, and keep sessions conservative (RPE 6–7).');
  if (s.underage) notes.push('Under 18: technique first, no maximal lifts, and train with a parent or coach involved.');
  if (p.injuries?.trim() || p.careAreas?.length) notes.push('Pick pain-free options for your injury. Never push through sharp, joint or worsening pain; see a physio if pain lasts more than about a week.');
  return notes;
}

export function progressionLine(level: CoachLevel): string {
  return level === 'beginner'
    ? 'Progression: add a rep each session until you reach the top of the range on every set, then add a little weight and start again (double progression).'
    : level === 'intermediate'
      ? 'Progression: add a little load or a set each week while RPE stays on target; deload every 4–8 weeks or when you feel run down.'
      : 'Progression: plan load in 3–5 week waves with a deload or test week; adjust from RPE and how sessions move.';
}

// ---------- today's session ----------

export const RED_FLAG_TEXT = 'You reported chest pain, dizziness or fainting during exercise. Stop and get checked by a doctor before training. The coach will not plan around it.';
const TOO_FEW_TEXT = 'Too few exercises are left with what you want to go easy on. Try another focus, or change it in your coach profile.';
const ILL_TEXT = 'Feeling ill: with symptoms below the neck (fever, chest symptoms) rest today. With a mild head cold only, an easy walk is fine.';

export function todayPlan(library: Exercise[], available: Set<string>, profile: CoachProfile, o: SessionOptions & { seed: string }, links: Links = noLinks): CoachPlan {
  const s = safetyOf(profile);
  const level = coachLevel(profile);
  const base = { assumptions: assumptions(profile), safety_notes: safetyNotes(profile, s), questions_for_user: questions(profile) };
  if (s.redFlag) return { type: 'message', summary: RED_FLAG_TEXT, ...base, sessions: [] };
  if (o.readiness === 'ill') return { type: 'message', summary: ILL_TEXT, ...base, sessions: [] };
  const pool = makePool(library, available, profile, o.seed);
  const session = buildSession(pool, o, s, links);
  if (!session.blocks.some((b) => b.name !== 'warm-up' && b.name !== 'cool-down')) return { type: 'message', summary: TOO_FEW_TEXT, ...base, sessions: [] };
  return { type: 'workout', summary: progressionLine(level), ...base, sessions: [session] };
}

export function assumptions(p: CoachProfile): string[] {
  const a: string[] = [];
  if (p.monthsTraining === undefined && !p.levelOverride) a.push('Training experience not given, so this starts at beginner level.');
  return a;
}

export function questions(p: CoachProfile): string[] {
  const q: string[] = [];
  if (!p.screen) q.push('Please answer the six safety questions in your coach profile.');
  return q;
}

// ---------- weekly plan (section 6.4) ----------

/** What the calendar already holds on a day. */
export interface BusyDay { names: string[]; hard: boolean }
export interface WeekOptions {
  /** By date. Such a day gets nothing extra, and counts as one of the week's sessions. */
  busy?: Map<string, BusyDay>;
  /** Dates marked as rest on the calendar. */
  rest?: Set<string>;
  /** The day before the plan starts was demanding (from your history or calendar). */
  hardBefore?: boolean;
}

export const SESSIONS_BY_LEVEL: Record<CoachLevel, number> = { beginner: 3, intermediate: 4, advanced: 5 };

interface DayInfo { date: string; wd: number; commits: Commitment[]; free: boolean; busy?: BusyDay }

const isHard = (c: Commitment) => c.kind === 'practice' || c.kind === 'match' || c.kind === 'shift';

/** Days to the next match (0 = match day) and since the last one, from the weekly match days. */
function mdOffsets(wd: number, matchDays: number[]) {
  if (!matchDays.length) return { to: Infinity, since: Infinity };
  return { to: Math.min(...matchDays.map((m) => (m - wd + 7) % 7)), since: Math.min(...matchDays.map((m) => (wd - m + 7) % 7)) };
}

/**
 * Seven days from `today`. Matches use match-day logic: MD+1 recovery, MD-1 activation, MD-2 short
 * upper/core, the rest of the free days hold the 1–2 strength sessions. Without matches, sessions
 * are spread over the free days (beginner 3, intermediate 4, advanced 5), avoiding days after hard
 * commitments where possible, with focus rotating by level. Days with a workout on the calendar and
 * rest days are left alone, and two demanding days never follow each other: the second becomes moderate or easy.
 */
export function weekPlan(library: Exercise[], available: Set<string>, profile: CoachProfile, today: string, seed: string, links: Links = noLinks, o: WeekOptions = {}): CoachPlan {
  const s = safetyOf(profile);
  const level = coachLevel(profile);
  const base = { assumptions: assumptions(profile), safety_notes: safetyNotes(profile, s), questions_for_user: questions(profile) };
  if (s.redFlag) return { type: 'message', summary: RED_FLAG_TEXT, ...base, sessions: [] };
  const pool = makePool(library, available, profile, seed);
  const days: DayInfo[] = Array.from({ length: 7 }, (_, i) => {
    const date = plusDays(today, i);
    const wd = weekdayOf(date);
    return { date, wd, commits: profile.commitments.filter((c) => c.day === wd), free: profile.freeDays.includes(wd) && !o.rest?.has(date), busy: o.busy?.get(date) };
  });
  const booked = days.filter((d) => d.busy).length;
  const wanted = profile.sessionsPerWeek ?? SESSIONS_BY_LEVEL[level];
  const matchDays = [...new Set(profile.commitments.filter((c) => c.kind === 'match').map((c) => c.day))];
  const kinds = new Map<string, { kind: SessionKind; why: string; minutes: number; power?: boolean; light?: boolean }>();
  const mins = profile.sessionMinutes;
  const reasons: string[] = [];

  const openDays = days.filter((d) => d.free && !d.busy && !d.commits.some((c) => c.kind === 'match'));
  if (matchDays.length) {
    const strength: DayInfo[] = [];
    for (const d of openDays) {
      const { to, since } = mdOffsets(d.wd, matchDays);
      if (since === 1) kinds.set(d.date, { kind: 'recovery', why: 'MD+1: recovery after the match (mobility, light core; add 20–30 min easy bike or walk).', minutes: Math.min(mins, 30) });
      else if (to === 1) kinds.set(d.date, { kind: 'activation', why: 'MD-1: short and sharp activation only, so you are fresh tomorrow.', minutes: Math.min(mins, 20) });
      else if (to === 2) kinds.set(d.date, { kind: 'upperCore', why: 'MD-2: moderate, upper body and core with low volume; legs stay fresh.', minutes: Math.min(mins, 35) });
      else strength.push(d);
    }
    // In season: 1–2 strength sessions, best on MD-4 / MD-3, then MD+2.
    const rank = (d: DayInfo) => { const { to, since } = mdOffsets(d.wd, matchDays); return to === 3 || to === 4 ? 0 : since === 2 ? 1 : 2; };
    const chosen = [...strength].sort((a, b) => rank(a) - rank(b) || a.date.localeCompare(b.date)).slice(0, level === 'beginner' ? 1 : 2).sort((a, b) => a.date.localeCompare(b.date));
    chosen.forEach((d, i) => {
      const { to, since } = mdOffsets(d.wd, matchDays);
      const tag = since === 2 ? 'MD+2' : `MD-${to}`;
      kinds.set(d.date, i === 0
        ? { kind: 'fullBodyA', why: `${tag}: main strength session of the week (lower + upper body).`, minutes: mins, power: profile.goal === 'sport' && level !== 'beginner' }
        : { kind: 'upperCore', why: `${tag}: upper-body strength and core, with short power work if your legs feel fresh.`, minutes: mins, power: level !== 'beginner' && to >= 3 });
    });
    // Fewer sessions wanted: the ones that matter least go first.
    const least: SessionKind[] = ['activation', 'recovery', 'upperCore', 'fullBodyA'];
    while (profile.sessionsPerWeek !== undefined && kinds.size > Math.max(0, wanted - booked)) kinds.delete([...kinds].sort((a, b) => least.indexOf(a[1].kind) - least.indexOf(b[1].kind))[0][0]);
    reasons.push('Match days set the week: strength sits on MD-4/MD-3 (or MD+2), activation on MD-1 and recovery on MD+1.');
    reasons.push('Team practices count as speed and conditioning, so no hard conditioning is added on top.');
  } else {
    const target = Math.max(0, wanted - booked);
    const near = (d: DayInfo, by: number) => days.find((x) => x.date === plusDays(d.date, by));
    const afterHard = (d: DayInfo) => { const y = near(d, -1); return y ? y.commits.some(isHard) || !!y.busy?.hard : !!o.hardBefore; };
    // Spread: take days in date order but skip a day right after a picked one when there is room.
    const sorted = [...openDays].sort((a, b) => Number(afterHard(a) || !!near(a, 1)?.busy?.hard) - Number(afterHard(b) || !!near(b, 1)?.busy?.hard) || a.date.localeCompare(b.date));
    const picked: DayInfo[] = [];
    for (const d of sorted) {
      if (picked.length >= target) break;
      const nextToPicked = picked.some((p) => Math.abs(days.indexOf(p) - days.indexOf(d)) === 1);
      if (!nextToPicked || openDays.length - picked.length <= target - picked.length) picked.push(d);
    }
    for (const d of sorted) if (picked.length < Math.min(target, openDays.length) && !picked.includes(d)) picked.push(d);
    picked.sort((a, b) => a.date.localeCompare(b.date));
    const cycle: SessionKind[] =
      picked.length <= 3 || level === 'beginner' ? ['fullBodyA', 'fullBodyB', 'fullBodyA']
        : picked.length === 4 ? ['upper', 'lower', 'upper', 'lower']
          : ['upper', 'lower', 'conditioning', 'upper', 'lower', 'conditioning', 'upper'];
    const rotation = picked.map((_, i) => cycle[i % cycle.length]);
    if ((profile.goal === 'fatLoss' || profile.goal === 'endurance') && picked.length >= 3) rotation[picked.length - 1] = 'conditioning';
    if (profile.goal === 'mobility') for (let i = 1; i < rotation.length; i += 2) rotation[i] = 'mobility';
    picked.forEach((d, i) => {
      const kind = rotation[i];
      const why = afterHard(d) ? 'Placed after a hard day, so keep it at the lower end of the targets.' : STRENGTH_KINDS.includes(kind) ? 'At least 48 h since the last heavy session for the same muscles.' : 'Different stress from the strength days, so they can recover.';
      kinds.set(d.date, { kind, why, minutes: mins, power: profile.goal === 'sport' && level !== 'beginner' && STRENGTH_KINDS.includes(kind) });
    });
    reasons.push(picked.length ? 'Sessions are on your free days, spread so hard days have recovery between them (high-low).' : 'No free day is left for another session this week.');
    if (picked.length < target) reasons.push(`You asked for ${wanted}, but only ${picked.length} free ${picked.length === 1 ? 'day is' : 'days are'} open.`);
  }
  if (booked) reasons.push(`${booked} ${booked === 1 ? 'day already has a workout' : 'days already have workouts'} on your calendar. Nothing is added there, and they count towards your week.`);

  // Two demanding days in a row: the second one becomes moderate, or easy when it would train the same thing.
  let before: { hard: boolean; kind?: SessionKind } = { hard: !!o.hardBefore };
  days.forEach((d, n) => {
    const k = kinds.get(d.date);
    if (k && KIND_INTENSITY[k.kind] === 'high') {
      const full = (x?: SessionKind) => x === 'fullBodyA' || x === 'fullBodyB';
      const next = days[n + 1];
      if (before.hard && (before.kind === k.kind || (full(before.kind) && full(k.kind)))) kinds.set(d.date, { ...k, kind: 'mobility', minutes: Math.min(k.minutes, 30), power: false, why: 'Easy on purpose: the day before is demanding and trains the same areas.' });
      else if (before.hard || next?.busy?.hard) kinds.set(d.date, { ...k, light: true, power: false, why: before.hard ? 'Moderate on purpose: the day before is demanding.' : 'Moderate on purpose: a demanding workout is on your calendar the next day.' });
    }
    const now = kinds.get(d.date);
    before = { hard: d.commits.some(isHard) || !!d.busy?.hard || (!!now && !now.light && KIND_INTENSITY[now.kind] === 'high'), kind: now?.kind };
  });

  const sessions: PlanSession[] = days.map((d) => {
    const dayName = WEEKDAYS[d.wd];
    const k = kinds.get(d.date);
    const commits = d.commits.map((c) => `${c.label || c.kind}${c.time ? ` ${c.time}` : ''}`).join(', ');
    if (k) {
      const session = buildSession(pool, { kind: k.kind, minutes: k.minutes, why: k.why, power: k.power, light: k.light, date: d.date, day: dayName }, s, links);
      return commits ? { ...session, focus: `${session.focus} Also today: ${commits}.` } : session;
    }
    if (d.busy) return { day: dayName, date: d.date, title: d.busy.names.join(', '), focus: `Already on your calendar.${commits ? ` Also: ${commits}.` : ''}`, duration_min: 0, intensity: d.busy.hard ? 'high' : 'low', blocks: [] };
    if (d.commits.length) {
      const hard = d.commits.some(isHard);
      return { day: dayName, date: d.date, title: commits, focus: d.commits.some((c) => c.kind === 'match') ? 'Match day.' : d.commits.some((c) => c.kind === 'practice') ? 'Team practice counts as speed and conditioning load.' : 'Fixed commitment.', duration_min: 0, intensity: hard ? 'high' : 'low', blocks: [] };
    }
    return { day: dayName, date: d.date, title: 'Rest', focus: o.rest?.has(d.date) ? 'Marked as a rest day on your calendar.' : d.free ? 'Optional: easy walk or 10 min of mobility.' : 'Rest day.', duration_min: 0, intensity: 'low', blocks: [] };
  });
  reasons.push(progressionLine(level));
  reasons.push('If something changes (extra match, missed day), make the plan again for the rest of the week rather than doubling up.');
  return { type: 'weekly_plan', summary: reasons.join('\n'), ...base, sessions };
}
