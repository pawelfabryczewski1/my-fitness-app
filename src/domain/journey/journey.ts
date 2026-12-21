import { ulid } from 'ulid';
import type { Journey, JourneyColor, JourneyGoal, WorkoutSession } from '../types';
import { dayKey, weekStart, weekStreak } from '../history/stats';

export const GOALS: JourneyGoal[] = ['strength', 'fatLoss', 'endurance', 'mobility', 'skill', 'custom'];
export const COLORS: JourneyColor[] = ['accent', 'rest', 'ready', 'done', 'danger', 'muted'];
export const ICONS = ['🎯', '🔥', '💪', '🏃', '🧘', '🦵', '⚡', '🏔️'];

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
    color: 'accent',
    icon: '🎯',
    status: 'active',
    workoutIds: [],
    createdAt: now,
    updatedAt: now,
    ...patch,
  };
}

export function duplicateJourney(j: Journey, now = Date.now()): Journey {
  return { ...structuredClone(j), id: ulid(), name: `${j.name} (copy)`, status: 'active', startDate: dayKey(now),
    endDate: j.endDate ? addDays(dayKey(now), daysBetween(j.startDate, j.endDate)) : undefined, createdAt: now, updatedAt: now, deletedAt: undefined };
}

export const perWeekOf = (j: Journey, id: string) => j.perWeek?.[id] ?? 1;
export const weeklyPlan = (j: Journey, liveIds?: Set<string>) =>
  j.workoutIds.filter((id) => !liveIds || liveIds.has(id)).reduce((a, id) => a + perWeekOf(j, id), 0);
export const totalDays = (j: Journey) => (j.endDate ? daysBetween(j.startDate, j.endDate) + 1 : undefined);
export const durationWeeks = (j: Journey) => { const d = totalDays(j); return d ? Math.ceil(d / 7) : undefined; };

export interface JourneyProgress {
  done: number; // sessions finished within this journey
  planned?: number; // weekly plan × weeks (only with an end date)
  pct?: number; // 0..1
  day: number; // 1-based day of the journey (0 = not started)
  totalDays?: number;
  streak: number; // weeks in a row with a journey session
  thisWeek: number;
  weekly: number;
}

export function journeySessions(j: Journey, sessions: WorkoutSession[]) {
  return sessions.filter((s) => !s.deletedAt && s.journeyId === j.id).sort((a, b) => b.startedAt - a.startedAt);
}

export function journeyProgress(j: Journey, sessions: WorkoutSession[], now = Date.now(), liveIds?: Set<string>): JourneyProgress {
  const mine = journeySessions(j, sessions);
  const weekly = weeklyPlan(j, liveIds);
  const weeks = durationWeeks(j);
  const planned = weeks ? weekly * weeks : undefined;
  const td = totalDays(j);
  const elapsed = daysBetween(j.startDate, dayKey(now)) + 1;
  const day = elapsed < 1 ? 0 : td ? Math.min(elapsed, td) : elapsed;
  const weekAgo = now - 7 * DAY;
  return {
    done: mine.length,
    planned,
    pct: planned ? Math.min(1, mine.length / planned) : undefined,
    day,
    totalDays: td,
    streak: weekStreak(mine, now),
    thisWeek: mine.filter((s) => s.startedAt > weekAgo).length,
    weekly,
  };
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
  if (p.planned && p.done >= p.planned) return { kind: 'finished' };
  const elapsed = daysBetween(j.startDate, dayKey(now));
  if (p.totalDays && elapsed >= p.totalDays) return { kind: 'ended' };
  if (!p.weekly) return { kind: 'open' };
  const by = Math.floor(elapsed / 7) * p.weekly - p.done;
  return by > 0 ? { kind: 'behind', by } : { kind: 'onTrack' };
}

/**
 * The workout to do next: the first one, in journey order, still short of its sessions for this
 * calendar week (Monday start). Undefined when the week's plan is done or nothing is planned.
 */
export function nextInJourney(j: Journey, sessions: WorkoutSession[], liveIds: Set<string>, now = Date.now()): string | undefined {
  const from = weekStart(now);
  const doneThisWeek = new Map<string, number>();
  for (const s of journeySessions(j, sessions)) if (s.startedAt >= from) doneThisWeek.set(s.circuitId, (doneThisWeek.get(s.circuitId) ?? 0) + 1);
  return j.workoutIds.find((id) => liveIds.has(id) && (doneThisWeek.get(id) ?? 0) < perWeekOf(j, id));
}

/** Journey filter on the Workouts page: OR across the chosen journeys; 'none' = in no live journey. */
export function matchesJourneyFilter(circuitId: string, selected: Set<string>, journeys: Journey[]): boolean {
  if (!selected.size) return true;
  const inAny = journeys.filter((j) => j.workoutIds.includes(circuitId));
  if (selected.has('none') && inAny.length === 0) return true;
  return inAny.some((j) => selected.has(j.id));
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
    goal: 'endurance', weeks: 4, color: 'done', icon: '💪', workouts: [{ templateKey: 'full-01', perWeek: 2 }, { templateKey: 'full-02', perWeek: 1 }] },
  { key: 'hiit-fat-burn-6w', name: 'HIIT fat-burn 6 weeks', objective: 'Burn fat with three interval sessions a week.',
    goal: 'fatLoss', weeks: 6, color: 'accent', icon: '🔥', target: { metric: 'Body weight', value: -3, unit: 'kg' },
    workouts: [{ templateKey: 'cardio-01', perWeek: 1 }, { templateKey: 'cardio-02', perWeek: 1 }, { templateKey: 'hiit-40-20', perWeek: 1 }] },
  { key: 'core-strength-4w', name: 'Strong core 4 weeks', objective: 'A stronger, more stable core: two abs sessions and one mixed session a week.',
    goal: 'strength', weeks: 4, color: 'rest', icon: '⚡', workouts: [{ templateKey: 'abs-01', perWeek: 1 }, { templateKey: 'abs-02', perWeek: 1 }, { templateKey: 'mix-01', perWeek: 1 }] },
  { key: 'lean-fit-8w', name: 'Lean & fit 8 weeks', objective: 'Four varied sessions a week mixing cardio, abs and full body.',
    goal: 'fatLoss', weeks: 8, color: 'ready', icon: '🏃', target: { metric: 'Body weight', value: -5, unit: 'kg' },
    workouts: [{ templateKey: 'mix-01', perWeek: 1 }, { templateKey: 'mix-02', perWeek: 1 }, { templateKey: 'cardio-01', perWeek: 1 }, { templateKey: 'full-01', perWeek: 1 }] },
];
