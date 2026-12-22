// Collections on the Workouts page with picture cards. A collection is a rule over what is already known
// about a workout (workoutFilters.ts), so nothing is stored on workouts, counts are always real, and a
// workout can be in several collections.
import type { WorkoutFacets } from '../search/workoutFilters';
import type { JourneyDefinition } from '../journey/engine/types';
import type { Circuit, Folder, Journey, WorkoutsPageSettings } from '../types';

export type CollectionKind = 'browse' | 'goal';
export interface Collection {
  key: string;
  kind: CollectionKind;
  /** Only for a folder: built-in ones take their words from i18n/discover.en.ts. */
  label?: string;
  /** The exercise whose illustration is the picture, and which of its two positions. */
  cover?: string;
  side?: 'left' | 'right';
  has: (w: WorkoutFacets) => boolean;
  /** Guided journeys for the same aim. Other journeys are found by their workouts. */
  defs?: string[];
}

const type = (...keys: string[]) => (w: WorkoutFacets) => keys.some((k) => w.types.includes(k));
const muscle = (...keys: string[]) => (w: WorkoutFacets) => keys.some((k) => w.muscles.includes(k));
const SHORT_SEC = 15 * 60;

const BUILT_IN: Collection[] = [
  { key: 'strength', kind: 'browse', cover: 'ex_goblet-squat', side: 'right', has: type('strength'), defs: ['def_stronger-legs', 'def_100-push-ups', 'def_20-pull-ups'] },
  { key: 'mobility', kind: 'browse', cover: 'ex_cossack-squat', side: 'right', has: type('mobility', 'flexibility'), defs: ['def_perfect-split'] },
  { key: 'core', kind: 'browse', cover: 'ex_mountain-climber', side: 'right', has: muscle('abs'), defs: ['def_advanced-core'] },
  { key: 'cardio', kind: 'browse', cover: 'ex_burpee', side: 'right', has: type('cardio') },
  { key: 'fullBody', kind: 'browse', cover: 'ex_kettlebell-swing', side: 'right', has: muscle('fullBody'), defs: ['def_athletic-performance'] },
  { key: 'noEquipment', kind: 'browse', cover: 'ex_push-up', side: 'left', has: (w) => w.equipment.includes('none') },
  { key: 'short', kind: 'browse', cover: 'ex_sprint-intervals', side: 'right', has: (w) => w.seconds > 0 && w.seconds < SHORT_SEC },
  { key: 'power', kind: 'goal', cover: 'ex_box-jump', side: 'right', has: type('plyometrics'), defs: ['def_explosive-performance', 'def_athletic-performance'] },
  { key: 'legs', kind: 'goal', cover: 'ex_barbell-back-squat', side: 'right', has: (w) => type('strength')(w) && muscle('legs')(w), defs: ['def_stronger-legs', 'def_lower-body'] },
  { key: 'hips', kind: 'goal', cover: 'ex_butterfly-stretch', side: 'left', has: (w) => type('mobility', 'flexibility')(w) && muscle('hips', 'adductors', 'glutes')(w), defs: ['def_perfect-split'] },
  { key: 'upperBody', kind: 'goal', cover: 'ex_pull-up', side: 'right', has: muscle('chest', 'back', 'shoulders', 'arms'), defs: ['def_100-push-ups', 'def_20-pull-ups'] },
  { key: 'speed', kind: 'goal', cover: 'ex_skater-jumps', side: 'right', has: type('speed') },
  { key: 'balance', kind: 'goal', cover: 'ex_single-leg-balance-with-reach', side: 'right', has: type('balance') },
];

const folderKey = (id: string) => `folder:${id}`;

/** Every collection there is, in your order. Folders are offered too, but only shown once you add them. */
export function allCollections(folders: Folder[], s: WorkoutsPageSettings | undefined): Collection[] {
  const own = folders.map((f): Collection => ({ key: folderKey(f.id), kind: 'browse', label: f.name, has: (w) => w.folderId === f.id }));
  const place = (c: Collection) => { const i = s?.order?.indexOf(c.key) ?? -1; return i < 0 ? Infinity : i; };
  return [...BUILT_IN, ...own].map((c, i) => ({ c, i })).sort((a, b) => (place(a.c) === place(b.c) ? a.i - b.i : place(a.c) - place(b.c))).map(({ c }) => c);
}

export const isShown = (c: Collection, s: WorkoutsPageSettings | undefined) =>
  (c.key.startsWith('folder:') ? !!s?.added?.includes(c.key) : !s?.hidden?.includes(c.key));

/** Workouts that can be done: no drafts and nothing empty. */
export const inCollection = (c: Collection, circuits: Circuit[], facets: Map<string, WorkoutFacets>) =>
  circuits.filter((x) => { const w = facets.get(x.id); return !x.isDraft && !!w && w.seconds > 0 && c.has(w); });

/** The full order after moving one card past its neighbour of the same kind; other cards keep their place. */
export function moveCollection(all: Collection[], key: string, by: -1 | 1, among: Collection[]): string[] {
  const order = all.map((c) => c.key);
  const i = among.findIndex((c) => c.key === key);
  const other = among[i + by];
  if (i < 0 || !other) return order;
  const a = order.indexOf(key); const b = order.indexOf(other.key);
  [order[a], order[b]] = [order[b], order[a]];
  return order;
}

/** Your journeys that mostly use these workouts (running ones first), then guided journeys you could start. */
export function journeysFor(c: Collection, workouts: Circuit[], journeys: Journey[], defs: JourneyDefinition[]) {
  const ids = new Set(workouts.map((w) => w.id));
  const mine = journeys.filter((j) => j.status !== 'archived' && (
    (j.defId && c.defs?.includes(j.defId)) || (j.workoutIds.length > 0 && j.workoutIds.filter((id) => ids.has(id)).length / j.workoutIds.length >= 1 / 2)));
  const running = new Set(journeys.filter((j) => j.status === 'active' || j.status === 'paused').map((j) => j.defId));
  return {
    mine: [...mine].sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active')),
    offered: defs.filter((d) => d.publication === 'published' && !!c.defs?.includes(d.id) && !running.has(d.id)),
  };
}
