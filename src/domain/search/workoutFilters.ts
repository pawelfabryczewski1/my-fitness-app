// Workouts page filters. A workout stores only its tags and an optional level; everything else is
// worked out from its exercises here, so no workout has to be labelled by hand.
import { workoutMix } from '../balance/analysis';
import { mainItems, workoutCategory, workoutLevel } from '../circuit/profile';
import { categoryValue } from '../categories';
import { isLowImpact } from '../coach/safety';
import { isCompleted } from '../history/stats';
import type { CircuitSummary } from '../summary/summary';
import type { Category, Circuit, Difficulty, Exercise, Folder, Journey, WorkoutSession } from '../types';

export interface Option { key: string; label: string }
/** A kind of training: in a workout when it is tagged with it, or when at least half of its main exercises are of it. */
interface Kind extends Option { from: string[]; equipment?: string[]; tags?: string[] }

const CATEGORY_KINDS: Kind[] = [
  { key: 'abs', label: 'Abs', from: ['core', 'abs'] },
  { key: 'agility', label: 'Agility', from: ['ladder', 'fastFeet'] },
  { key: 'balance', label: 'Balance', from: [] },
  { key: 'bands', label: 'Bands', from: ['bands'], equipment: ['band'] },
  { key: 'cardio', label: 'Cardio', from: ['cardio', 'cardioMoves', 'hiit'] },
  { key: 'flexibility', label: 'Flexibility', from: ['stretches', 'splits'] },
  { key: 'mobility', label: 'Mobility', from: ['mobility'] },
  { key: 'plyometrics', label: 'Plyometrics', from: ['plyometric', 'jumps'] },
  { key: 'strength', label: 'Strength', from: ['strength', 'hypertrophy'] },
  { key: 'stretching', label: 'Stretching', from: ['stretches'] },
];
const kind = (key: string) => CATEGORY_KINDS.find((k) => k.key === key)!;
export const TYPE_KINDS: Kind[] = [
  kind('strength'), kind('cardio'), kind('mobility'), kind('flexibility'), kind('plyometrics'),
  { key: 'speed', label: 'Speed', from: ['fastFeet', 'ladder'], tags: ['agility'] },
  kind('balance'),
  { key: 'recovery', label: 'Recovery', from: ['stretches', 'cooldown', 'foamRoll'] },
];

/** In a workout when at least a third of its main exercises train it, like the calendar's muscle warnings. */
interface MuscleGroup extends Option { regions: string[]; muscles: string[] }
export const MUSCLE_GROUPS: MuscleGroup[] = [
  { key: 'abs', label: 'Abs', regions: ['core'], muscles: ['abs', 'obliques', 'transverse'] },
  { key: 'legs', label: 'Legs', regions: ['quads', 'hamstrings', 'calves', 'glutes'], muscles: ['quads', 'hamstrings', 'calves', 'glutes', 'adductors', 'abductors'] },
  { key: 'glutes', label: 'Glutes', regions: ['glutes'], muscles: ['glutes'] },
  { key: 'hips', label: 'Hips', regions: [], muscles: ['hipFlexors', 'adductors', 'abductors'] },
  { key: 'adductors', label: 'Adductors', regions: [], muscles: ['adductors'] },
  { key: 'hamstrings', label: 'Hamstrings', regions: ['hamstrings'], muscles: ['hamstrings'] },
  { key: 'quads', label: 'Quadriceps', regions: ['quads'], muscles: ['quads'] },
  { key: 'calves', label: 'Calves', regions: ['calves'], muscles: ['calves'] },
  { key: 'back', label: 'Back', regions: ['back'], muscles: ['upperBack', 'lats', 'traps', 'lowerBack'] },
  { key: 'shoulders', label: 'Shoulders', regions: ['shoulders'], muscles: ['frontDelts', 'sideDelts', 'rearDelts'] },
  { key: 'chest', label: 'Chest', regions: ['chest'], muscles: ['chest'] },
  { key: 'arms', label: 'Arms', regions: ['biceps', 'triceps', 'forearms'], muscles: ['biceps', 'triceps', 'forearms'] },
  { key: 'fullBody', label: 'Full body', regions: ['fullBody'], muscles: [] },
];

/** From (included) up to (not included), in minutes. */
export const DURATIONS = [
  { key: '0-5', from: 0, to: 5 }, { key: '5-10', from: 5, to: 10 }, { key: '10-15', from: 10, to: 15 }, { key: '15-30', from: 15, to: 30 },
  { key: '30-45', from: 30, to: 45 }, { key: '45-60', from: 45, to: 60 }, { key: '60+', from: 60, to: Infinity },
];
export const NO_EQUIPMENT = 'none';
/** 'stopped' = started at least once, but always stopped before half of it. */
export const DONE_STATES = ['completed', 'stopped', 'never'] as const;
export type DoneState = (typeof DONE_STATES)[number];

/** What you would normally only find in a gym. Everything else is small enough for home. */
const GYM_EQUIPMENT = ['barbell', 'plates', 'cable', 'machine', 'bench', 'box', 'cardioMachine'];
export const PLACES = ['home', 'gym'] as const;

export const FILTER_GROUPS = ['durations', 'levels', 'categories', 'places', 'equipment', 'muscles', 'types', 'journeys', 'done'] as const;
export type FilterGroup = (typeof FILTER_GROUPS)[number];
export interface WorkoutFilters extends Record<FilterGroup, string[]> {
  /** 'all', 'none' (in no folder) or a folder id. */
  folderId: string;
  favoritesOnly: boolean;
  /** Only workouts that fit in this many minutes. */
  maxMinutes?: number;
  /** The equipment at hand: only workouts that need nothing else. Empty = none. Missing = doesn't matter. */
  have?: string[];
  /** Only workouts without jumping, running or quick feet. */
  lowImpact?: boolean;
}
export const NO_FILTERS: WorkoutFilters = { durations: [], levels: [], categories: [], places: [], equipment: [], muscles: [], types: [], journeys: [], done: [], folderId: 'all', favoritesOnly: false };

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const tagKey = (tag: string) => `tag:${tag.trim().toLowerCase()}`;
const ofGroup = (categories: Category[], groups: Category['group'][]) => categories.filter((c) => c.isCustom && !c.deletedAt && groups.includes(c.group));

/** Built-in categories, then your own: the tags you use and the categories you added in Settings. */
export function categoryOptions(circuits: Circuit[], categories: Category[]): Option[] {
  const own = new Map<string, Option>();
  for (const c of ofGroup(categories, ['type'])) own.set(c.label.toLowerCase(), { key: c.key, label: c.label });
  for (const tag of circuits.flatMap((c) => c.tags)) {
    const id = tag.trim().toLowerCase();
    if (id && !own.has(id) && !CATEGORY_KINDS.some((k) => same(k.label, tag))) own.set(id, { key: tagKey(tag), label: tag.trim() });
  }
  return [...CATEGORY_KINDS, ...[...own.values()].sort((a, b) => a.label.localeCompare(b.label))];
}
export const muscleOptions = (categories: Category[]): Option[] =>
  [...MUSCLE_GROUPS, ...ofGroup(categories, ['bodyRegion', 'muscle']).map((c) => ({ key: c.key, label: c.label }))];

/** What one workout can be filtered, sorted and found by. */
export interface WorkoutFacets extends Record<Exclude<FilterGroup, 'levels'>, string[]> {
  levels: Difficulty[];
  seconds: number;
  lowImpact: boolean;
  folderId?: string;
  isFavorite: boolean;
  timesDone: number;
  lastDone?: number;
}

export interface FacetContext {
  exMap: Map<string, Exercise>;
  categories: Category[];
  folders: Folder[];
  /** Live journeys only. */
  journeys: Journey[];
  /** By workout id, see `doneByWorkout`. */
  done: Map<string, { times: number; last?: number }>;
}

/** Finished sessions per workout. One that was only ever stopped early is listed with 0 times. */
export function doneByWorkout(sessions: WorkoutSession[]) {
  const m = new Map<string, { times: number; last?: number }>();
  for (const s of sessions) {
    const d = m.get(s.circuitId) ?? { times: 0 };
    m.set(s.circuitId, !isCompleted(s) ? d : { times: d.times + 1, last: Math.max(d.last ?? 0, s.startedAt) });
  }
  return m;
}

export function workoutFacets(c: Circuit, summary: CircuitSummary, ctx: FacetContext): WorkoutFacets {
  const main = mainItems(c).map((x) => ctx.exMap.get(x.exerciseId)).filter((e): e is Exercise => !!e);
  const share = (test: (e: Exercise) => boolean) => (main.length ? main.filter(test).length / main.length : 0);
  const tagged = (label: string) => c.tags.some((tag) => same(tag, label));
  const isKind = (k: Kind) => tagged(k.label) || !!k.tags?.some(tagged)
    || share((e) => e.categoryKeys.some((x) => k.from.includes(x)) || !!k.equipment?.some((x) => e.equipmentKeys.includes(x))) >= 1 / 2;
  const trains = (regions: string[], muscles: string[]) => share((e) => e.categoryKeys.some((x) => regions.includes(x)) || e.primaryMuscles.some((x) => muscles.includes(x))) >= 1 / 3;
  const mix = workoutMix(c, ctx.exMap);
  const level = workoutLevel(c, ctx.exMap);
  const needs = summary.equipmentKeys.filter((k) => k !== 'bodyweight');
  const minutes = summary.totalSec / 60;
  const mine = ctx.journeys.filter((j) => j.workoutIds.includes(c.id)).map((j) => j.id);
  const done = ctx.done.get(c.id);
  const empty = summary.exerciseCount === 0;
  return {
    seconds: summary.totalSec,
    // Every exercise counts, the warm-up too. One that isn't known can't be promised.
    lowImpact: !empty && c.blocks.every((b) => b.exercises.every((x) => { const e = ctx.exMap.get(x.exerciseId); return !!e && isLowImpact(e); })),
    durations: empty ? [] : DURATIONS.filter((d) => minutes >= d.from && minutes < d.to).map((d) => d.key),
    levels: level ? [level] : [],
    categories: [
      ...CATEGORY_KINDS.filter(isKind).map((k) => k.key),
      ...c.tags.map(tagKey),
      ...ofGroup(ctx.categories, ['type']).filter((x) => isKind({ key: x.key, label: x.label, from: [x.key] })).map((x) => x.key),
    ],
    // Speed and balance are also recognised by what the workout trains, as on the balance page.
    types: TYPE_KINDS.filter((k) => isKind(k) || (mix && (k.key === 'speed' || k.key === 'balance') && mix.share[k.key] >= 1 / 3)).map((k) => k.key),
    muscles: [
      ...MUSCLE_GROUPS.filter((g) => trains(g.regions, g.muscles) || (g.key === 'fullBody' && (tagged(g.label) || workoutCategory(c, ctx.exMap) === 'Full body'))).map((g) => g.key),
      ...ofGroup(ctx.categories, ['bodyRegion', 'muscle']).filter((x) => trains([categoryValue(x)], [categoryValue(x)])).map((x) => x.key),
    ],
    // Without gym equipment a workout fits both.
    places: empty ? [] : needs.some((k) => GYM_EQUIPMENT.includes(k)) ? ['gym'] : ['home', 'gym'],
    equipment: empty ? [] : needs.length ? needs : [NO_EQUIPMENT],
    journeys: mine.length ? mine : ['none'],
    done: [done?.times ? 'completed' : done ? 'stopped' : 'never'],
    folderId: ctx.folders.some((f) => f.id === c.folderId) ? c.folderId : undefined,
    isFavorite: c.isFavorite,
    timesDone: done?.times ?? 0,
    lastDone: done?.last,
  };
}

/** Whether this equipment is enough. Weight plates come with a barbell. */
const enough = (w: WorkoutFacets, have: string[]) =>
  w.equipment.length > 0 && w.equipment.every((k) => k === NO_EQUIPMENT || have.includes(k) || (k === 'plates' && have.includes('barbell')));

/** Within a group any choice will do; every group in use must match. `skip` leaves one group out, for the counts beside its options. */
export function matchesWorkout(w: WorkoutFacets, f: WorkoutFilters, fits: (seconds: number, minutes: number) => boolean, skip?: FilterGroup): boolean {
  if (f.favoritesOnly && !w.isFavorite) return false;
  if (f.folderId !== 'all' && (w.folderId ?? 'none') !== f.folderId) return false;
  if (f.maxMinutes && !(w.seconds > 0 && fits(w.seconds, f.maxMinutes))) return false;
  if (f.have && !enough(w, f.have)) return false;
  if (f.lowImpact && !w.lowImpact) return false;
  return FILTER_GROUPS.every((g) => g === skip || !f[g].length || f[g].some((x) => (w[g] as string[]).includes(x)));
}

export const filterCount = (f: WorkoutFilters) =>
  FILTER_GROUPS.reduce((n, g) => n + f[g].length, 0) + (f.maxMinutes ? 1 : 0) + (f.have ? 1 : 0) + (f.lowImpact ? 1 : 0) + (f.folderId !== 'all' ? 1 : 0) + (f.favoritesOnly ? 1 : 0);
