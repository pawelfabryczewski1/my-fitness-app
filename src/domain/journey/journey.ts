import { ulid } from 'ulid';
import type { Circuit, Difficulty, Exercise, Journey, JourneyColor, JourneyGoal, JourneyMilestone, WorkoutSession } from '../types';
import { dayKey, isCompleted, weekStart, weekStreak } from '../history/stats';
import { LEVELS, workoutLevel } from '../circuit/profile';
import { changes, evaluate, isGuided, type GuidedJourney } from './engine/engine';
import { paceOf } from './engine/adapt';

export const GOALS: JourneyGoal[] = ['strength', 'fatLoss', 'endurance', 'mobility', 'skill', 'custom'];
export const COLORS: JourneyColor[] = ['category', 'accent', 'rest', 'ready', 'done', 'danger', 'muted'];
export const ICONS = ['🎯', '🔥', '💪', '🏃', '🧘', '🦵', '⚡', '🏔️', '🏋️', '🤸', '🦋', '🌿', '🧤', '⚖️', '⚽', '❤️', '🔀', '🧗', '🌳', '🛡️'];

const DAY = 86_400_000;
/** Local midnight of a YYYY-MM-DD date. */
export function parseDay(d: string): number {
  const [y, m, dd] = d.split('-').map(Number);
  return new Date(y, m - 1, dd).getTime();
}
export const addDays = (d: string, n: number) => { const t = new Date(parseDay(d)); t.setDate(t.getDate() + n); return dayKey(t.getTime()); };
/** Whole days from a to b (b - a), DST-safe. */
export const daysBetween = (a: string, b: string) => Math.round((parseDay(b) - parseDay(a)) / DAY);

export function createJourney(patch: Partial<Journey> = {}, now = Date.now()): Journey {
  return {
    id: ulid(),
    name: 'My journey',
    objective: '',
    goal: 'custom',
    startDate: dayKey(now),
    color: 'category',
    icon: '🎯',
    status: 'active',
    workoutIds: [],
    createdAt: now,
    updatedAt: now,
    ...patch,
  };
}

export function duplicateJourney(j: Journey, now = Date.now()): Journey {
  return { ...structuredClone(j), skips: undefined, milestones: j.milestones?.map((m) => ({ ...m, doneAt: undefined })), id: ulid(), name: `${j.name} (copy)`, status: 'active', startDate: dayKey(now),
    endDate: j.endDate ? addDays(dayKey(now), daysBetween(j.startDate, j.endDate)) : undefined, createdAt: now, updatedAt: now, deletedAt: undefined };
}

export const perWeekOf = (j: Journey, id: string) => j.perWeek?.[id] ?? 1;
/** Doesn't count towards the plan: marked optional, or planned 0 times a week. */
export const isOptional = (j: Pick<Journey, 'optionalIds' | 'perWeek'>, id: string) => !!j.optionalIds?.includes(id) || j.perWeek?.[id] === 0;
/** Workouts that exist and are finished being built. */
export const liveWorkoutIds = (circuits: Iterable<Circuit>) => new Set([...circuits].filter((c) => !c.isDraft && !c.deletedAt).map((c) => c.id));
export const weeklyPlan = (j: Journey, liveIds?: Set<string>) =>
  j.workoutIds.filter((id) => (!liveIds || liveIds.has(id)) && !isOptional(j, id)).reduce((a, id) => a + perWeekOf(j, id), 0);
export const totalDays = (j: Journey) => (j.endDate ? daysBetween(j.startDate, j.endDate) + 1 : undefined);
export const durationWeeks = (j: Journey) => { const d = totalDays(j); return d ? Math.ceil(d / 7) : undefined; };

/** Where one workout of a journey stands. */
export interface WorkoutStanding {
  /** Completed sessions, extra ones included. */
  done: number;
  /** Sessions it needs in all, after skips; undefined without an end date. 0 = optional or skipped altogether. */
  goal?: number;
  skipped: number;
  optional: boolean;
  /** Only in journeys that are set to unlock in order. */
  locked: boolean;
}

export interface JourneyProgress {
  /** Completed workouts that count towards the plan. */
  done: number;
  /** The whole plan: every workout's sessions, minus skipped ones (only with an end date). */
  planned?: number;
  /** Completed on top of the plan: optional workouts and repeats beyond it. */
  extra: number;
  skipped: number;
  pct?: number; // 0..1
  /** Guided journeys: every challenge is done. */
  complete?: boolean;
  day: number; // 1-based day of the journey (0 = not started)
  totalDays?: number;
  streak: number; // weeks in a row with a journey session
  thisWeek: number;
  weekly: number;
  /** Completed workouts a week since the first day. */
  frequency: number;
  lastActivity?: number;
  workouts: Map<string, WorkoutStanding>;
  /** When each counted workout was completed, oldest first: the nth entry is the moment n were done. */
  timeline: number[];
}

/** Every session started from this journey, newest first, also the ones ended early. */
export function journeySessions(j: Journey, sessions: WorkoutSession[]) {
  return sessions.filter((s) => !s.deletedAt && s.journeyId === j.id).sort((a, b) => b.startedAt - a.startedAt);
}

/**
 * Progress, from the training history only. Each workout counts up to its own share of the plan, so
 * repeating one doesn't stand in for the others. Work done on a workout that was removed since keeps
 * counting, in the total too: only what was still to do disappears.
 */
export function journeyProgress(j: Journey, sessions: WorkoutSession[], now = Date.now(), liveIds?: Set<string>): JourneyProgress {
  const all = journeySessions(j, sessions);
  const mine = all.filter(isCompleted);
  if (isGuided(j)) return guidedProgress(j, sessions, all, mine, now);
  const ids = j.workoutIds.filter((id) => !liveIds || liveIds.has(id));
  const weeks = durationWeeks(j);
  const times = new Map<string, number>();
  for (const s of mine) times.set(s.circuitId, (times.get(s.circuitId) ?? 0) + 1);

  const workouts = new Map<string, WorkoutStanding>();
  let open = true; // no earlier workout is still waiting for its first time
  for (const id of ids) {
    const done = times.get(id) ?? 0;
    const skipped = (j.skips ?? []).filter((x) => x.workoutId === id).length;
    const optional = isOptional(j, id);
    const target = optional ? 0 : weeks ? perWeekOf(j, id) * weeks : undefined;
    const goal = target === undefined ? undefined : Math.max(Math.min(done, target), target - skipped);
    workouts.set(id, { done, goal, skipped, optional, locked: !!j.inOrder && !open && done === 0 });
    if (!optional && !done && !skipped) open = false;
  }

  const counted = new Map<string, number>();
  const timeline: number[] = [];
  for (const s of [...mine].reverse()) {
    const w = workouts.get(s.circuitId);
    const n = (counted.get(s.circuitId) ?? 0) + 1;
    counted.set(s.circuitId, n);
    if (!w || (!w.optional && (w.goal === undefined || n <= w.goal))) timeline.push(s.endedAt);
  }
  const removed = mine.filter((s) => !workouts.has(s.circuitId)).length;
  const planned = weeks ? [...workouts.values()].reduce((a, w) => a + (w.goal ?? 0), 0) + removed : undefined;
  const td = totalDays(j);
  const day = dayOf(j, now);
  const weekAgo = now - 7 * DAY;
  return {
    done: timeline.length,
    planned,
    extra: mine.length - timeline.length,
    skipped: [...workouts.values()].reduce((a, w) => a + (w.optional ? 0 : w.skipped), 0),
    pct: planned ? Math.min(1, timeline.length / planned) : undefined,
    day,
    totalDays: td,
    streak: weekStreak(mine, now),
    thisWeek: mine.filter((s) => s.startedAt > weekAgo).length,
    weekly: weeklyPlan(j, liveIds),
    frequency: mine.length / Math.max(1, day / 7),
    lastActivity: all[0]?.startedAt,
    workouts,
    timeline,
  };
}

const dayOf = (j: Journey, now: number) => {
  const td = totalDays(j);
  const elapsed = daysBetween(j.startDate, dayKey(now)) + 1;
  return elapsed < 1 ? 0 : td ? Math.min(elapsed, td) : elapsed;
};

/** The same summary for a guided journey; every rule comes from the engine. */
function guidedProgress(j: GuidedJourney, sessions: WorkoutSession[], all: WorkoutSession[], mine: WorkoutSession[], now: number): JourneyProgress {
  const s = evaluate(j, sessions, now);
  const steps = s.challenges.flatMap((c) => c.steps);
  const workouts = new Map(j.workoutIds.map((id): [string, WorkoutStanding] => {
    const here = steps.filter((x) => x.workoutId === id);
    return [id, { done: mine.filter((x) => x.circuitId === id).length, skipped: 0, optional: here.every((x) => x.def.optional), locked: here.every((x) => x.status === 'locked') }];
  }));
  const day = dayOf(j, now);
  return {
    done: mine.length, extra: 0, skipped: 0, pct: s.pct, complete: s.complete, day, totalDays: totalDays(j), streak: weekStreak(mine, now),
    thisWeek: mine.filter((x) => x.startedAt > now - 7 * DAY).length, weekly: s.pace, frequency: mine.length / Math.max(1, day / 7),
    lastActivity: all[0]?.startedAt, workouts, timeline: [...mine].reverse().map((x) => x.endedAt),
  };
}

/** The level most of its workouts have or exceed, unless you chose one. */
export function journeyLevel(j: Journey, circuits: Map<string, Circuit>, exMap: Map<string, Exercise>): Difficulty | undefined {
  if (j.difficulty && LEVELS.includes(j.difficulty)) return j.difficulty;
  const ranks = j.workoutIds.map((id) => circuits.get(id)).map((c) => c && workoutLevel(c, exMap)).filter((l): l is Difficulty => !!l).map((l) => LEVELS.indexOf(l)).sort();
  return ranks.length ? LEVELS[ranks[Math.floor(ranks.length / 2)]] : undefined;
}

export interface MilestoneState {
  key: string;
  /** Built-in ones have a kind; your own a name. */
  kind: 'first' | 'part' | 'finish' | 'own';
  pct?: number;
  own?: JourneyMilestone;
  /** Counted workouts it takes; undefined = ticked by hand. */
  need?: number;
  /** When it was reached. */
  at?: number;
}

/** Milestones in the order you will meet them; the ones ticked by hand come last. Quarters need an end date. */
export function journeyMilestones(j: Journey, p: JourneyProgress, sessions: WorkoutSession[] = []): MilestoneState[] {
  // Its own targets and stages, not a share of the workouts.
  if (isGuided(j)) {
    return evaluate(j, sessions).challenges.flatMap((c): MilestoneState[] => [...c.milestones.map((m) => ({ key: m.def.id, kind: 'own' as const, own: { id: m.def.id, name: m.def.name }, at: m.at })), { key: c.def.id, kind: 'own', own: { id: c.def.id, name: c.def.name }, at: c.doneAt }]);
  }
  const at = (n: number) => p.timeline[n - 1];
  const auto = (key: string, kind: MilestoneState['kind'], need: number, more: Partial<MilestoneState> = {}): MilestoneState => ({ key, kind, need, at: at(need), ...more });
  const total = p.planned ?? 0;
  const out: MilestoneState[] = [auto('first', 'first', 1)];
  // Very short journeys: a quarter would be the same workout as the first or the last one.
  if (total >= 4) for (const pct of [25, 50, 75]) out.push(auto(`p${pct}`, 'part', Math.ceil((total * pct) / 100), { pct }));
  if (total) out.push(auto('finish', 'finish', total));
  for (const m of j.milestones ?? []) out.push(m.workouts ? auto(m.id, 'own', m.workouts, { own: m }) : { key: m.id, kind: 'own', own: m, at: m.doneAt });
  return out.map((m, i) => ({ m, i })).sort((a, b) => (a.m.need ?? Infinity) - (b.m.need ?? Infinity) || a.i - b.i).map(({ m }) => m);
}

/** What finishing `s` has just reached. */
export function newMilestones(j: Journey, sessions: WorkoutSession[], s: WorkoutSession, liveIds: Set<string>): MilestoneState[] {
  if (isGuided(j)) {
    const rest = sessions.filter((x) => x.id !== s.id);
    return changes(evaluate(j, rest, s.endedAt), evaluate(j, [...rest, s], s.endedAt)).flatMap((e): MilestoneState[] =>
      (e.kind === 'journey' ? [{ key: 'finish', kind: 'finish', at: s.endedAt }] : e.kind === 'unlocked' ? [] : [{ key: e.id, kind: 'own', own: { id: e.id, name: e.name }, at: s.endedAt }]));
  }
  const states = (list: WorkoutSession[]) => journeyMilestones(j, journeyProgress(j, list, s.endedAt, liveIds));
  const before = new Set(states(sessions.filter((x) => x.id !== s.id)).filter((m) => m.at).map((m) => m.key));
  return states([...sessions.filter((x) => x.id !== s.id), s]).filter((m) => m.at && !before.has(m.key));
}

export type JourneyState =
  | { kind: 'notStarted' | 'paused' | 'completed' | 'archived' | 'upcoming' | 'finished' | 'ended' | 'onTrack' | 'open' }
  | { kind: 'behind'; by: number };

/**
 * Where a journey stands. Pace looks at the full weeks since its start date: the running week never counts
 * against you. 'finished' = every planned workout done; 'ended' = the end date passed first;
 * 'open' = active with nothing planned per week, so there is no pace to compare with.
 */
export function journeyState(j: Journey, p: JourneyProgress, now = Date.now()): JourneyState {
  if (j.status === 'paused') return { kind: p.done ? 'paused' : 'notStarted' };
  if (j.status !== 'active') return { kind: j.status };
  if (p.day < 1) return { kind: 'upcoming' };
  if (p.complete || (p.planned && p.done >= p.planned)) return { kind: 'finished' };
  if (isGuided(j)) return { kind: 'open' }; // moves on by its own rules, so there is no pace to fall behind
  const elapsed = daysBetween(j.startDate, dayKey(now));
  if (p.totalDays && elapsed >= p.totalDays) return { kind: 'ended' };
  if (!p.weekly) return { kind: 'open' };
  const by = Math.floor(elapsed / 7) * p.weekly - p.done - p.skipped;
  return by > 0 ? { kind: 'behind', by } : { kind: 'onTrack' };
}

/**
 * The workout to do next: the first one, in journey order, still short of its sessions for this
 * calendar week (Monday start) and not finished, optional, locked or skipped. Undefined when the
 * week's plan is done or nothing is planned.
 */
export function nextInJourney(j: Journey, sessions: WorkoutSession[], liveIds: Set<string>, now = Date.now()): string | undefined {
  const from = weekStart(now);
  if (isGuided(j)) {
    const week = journeySessions(j, sessions).filter((s) => s.startedAt >= from && isCompleted(s)).length;
    return week < paceOf(j.adjustments, j.run.def.perWeek) ? evaluate(j, sessions, now).workout?.workoutId : undefined;
  }
  const p = journeyProgress(j, sessions, now, liveIds);
  const mine = journeySessions(j, sessions).filter((s) => s.startedAt >= from && isCompleted(s));
  const thisWeek = (id: string) => mine.filter((s) => s.circuitId === id).length + (j.skips ?? []).filter((x) => x.workoutId === id && x.at >= from).length;
  return j.workoutIds.find((id) => {
    const w = p.workouts.get(id);
    return !!w && !w.optional && !w.locked && (w.goal === undefined || w.done < w.goal) && thisWeek(id) < perWeekOf(j, id);
  });
}

export interface JourneyTemplate {
  key: string;
  name: string;
  objective: string;
  goal: JourneyGoal;
  weeks: number;
  color: JourneyColor;
  icon: string;
  target?: Journey['target'];
  /** Ready-made workout template keys with sessions per week. */
  workouts: { templateKey: string; perWeek: number }[];
}

export const JOURNEY_TEMPLATES: JourneyTemplate[] = [
  { key: 'beginner-full-body-4w', name: 'Beginner full-body 4 weeks', objective: 'Build the habit: three short full-body sessions a week, all bodyweight.',
    goal: 'endurance', weeks: 4, color: 'category', icon: '💪', workouts: [{ templateKey: 'full-01', perWeek: 2 }, { templateKey: 'full-02', perWeek: 1 }] },
  { key: 'hiit-fat-burn-6w', name: 'HIIT fat-burn 6 weeks', objective: 'Burn fat with three interval sessions a week.',
    goal: 'fatLoss', weeks: 6, color: 'category', icon: '🔥', target: { metric: 'Body weight', value: -3, unit: 'kg' },
    workouts: [{ templateKey: 'cardio-01', perWeek: 1 }, { templateKey: 'cardio-02', perWeek: 1 }, { templateKey: 'hiit-40-20', perWeek: 1 }] },
  { key: 'core-strength-4w', name: 'Strong core 4 weeks', objective: 'A stronger, more stable core: two abs sessions and one mixed session a week.',
    goal: 'strength', weeks: 4, color: 'category', icon: '⚡', workouts: [{ templateKey: 'abs-01', perWeek: 1 }, { templateKey: 'abs-02', perWeek: 1 }, { templateKey: 'mix-01', perWeek: 1 }] },
  { key: 'lean-fit-8w', name: 'Lean & fit 8 weeks', objective: 'Four varied sessions a week mixing cardio, abs and full body.',
    goal: 'fatLoss', weeks: 8, color: 'category', icon: '🏃', target: { metric: 'Body weight', value: -5, unit: 'kg' },
    workouts: [{ templateKey: 'mix-01', perWeek: 1 }, { templateKey: 'mix-02', perWeek: 1 }, { templateKey: 'cardio-01', perWeek: 1 }, { templateKey: 'full-01', perWeek: 1 }] },
  { key: 'road-better-balance', name: 'Road to Better Balance', objective: 'Stand steadier on one leg: balance and single-leg control twice a week, plus one hip mobility session.',
    goal: 'skill', weeks: 6, color: 'category', icon: '⚖️', target: { metric: 'Single-leg stand, eyes closed', value: 30, unit: 's' },
    workouts: [{ templateKey: 'control-01', perWeek: 1 }, { templateKey: 'gk-stability', perWeek: 1 }, { templateKey: 'hipmob-01', perWeek: 1 }] },
];
