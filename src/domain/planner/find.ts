// Finding a workout for a window: simple tests that can each be taken away, so an empty list can say which one is in the way.
import { NO_EQUIPMENT, type WorkoutFacets } from '../search/workoutFilters';
import type { Circuit, Difficulty } from '../types';
import type { PlanSnapshot, TrainingType } from './types';

export const PICK_SOURCES = ['all', 'mine', 'ready', 'journeys'] as const;
export const PICK_SORTS = ['best', 'name', 'shortest', 'longest'] as const;
export type PickSort = (typeof PICK_SORTS)[number];

export interface PickFilters {
  /** Only what ends before the window does. */
  fits: boolean;
  /** Minutes, both included. */
  min?: number;
  max?: number;
  types: TrainingType[];
  levels: Difficulty[];
  /** Equipment at hand: only workouts that need nothing else. Empty = none. Missing = doesn't matter. */
  have?: string[];
  /** Contains one of these. */
  uses: string[];
  /** Muscle groups of the Workouts page. */
  muscles: string[];
  tag?: string;
  lowImpact: boolean;
  favorites: boolean;
  recent: boolean;
  shortlist: boolean;
  source: (typeof PICK_SOURCES)[number];
  sort: PickSort;
}
export const NO_PICK_FILTERS: PickFilters = { fits: true, types: [], levels: [], uses: [], muscles: [], lowImpact: false, favorites: false, recent: false, shortlist: false, source: 'all', sort: 'best' };

export interface Candidate { c: Circuit; snap: PlanSnapshot; facets: WorkoutFacets }
export interface PickContext {
  /** Free seconds from the chosen start; missing when no time is chosen. */
  seconds?: number;
  shortlist: Set<string>;
  /** Level from the coach profile. */
  level?: Difficulty;
  now: number;
}
export type PickKey = 'fits' | 'length' | 'types' | 'levels' | 'have' | 'uses' | 'muscles' | 'tag' | 'lowImpact' | 'favorites' | 'recent' | 'shortlist' | 'source';

const RECENT = 30 * 86_400_000;
const REPEAT = 3 * 86_400_000;
const covers = (have: string[], needs: string[]) => needs.every((k) => k === NO_EQUIPMENT || k === 'bodyweight' || have.includes(k) || (k === 'plates' && have.includes('barbell')));

function tests(f: PickFilters, x: PickContext): Map<PickKey, (w: Candidate) => boolean> {
  const m = new Map<PickKey, (w: Candidate) => boolean>();
  if (f.fits && x.seconds !== undefined) m.set('fits', (w) => w.snap.seconds <= x.seconds!);
  if (f.min !== undefined || f.max !== undefined) m.set('length', (w) => w.snap.seconds >= (f.min ?? 0) * 60 && w.snap.seconds <= (f.max ?? Infinity) * 60);
  if (f.types.length) m.set('types', (w) => f.types.includes(w.snap.type));
  if (f.levels.length) m.set('levels', (w) => !!w.snap.level && f.levels.includes(w.snap.level));
  if (f.have) m.set('have', (w) => covers(f.have!, w.snap.equipment));
  if (f.uses.length) m.set('uses', (w) => f.uses.some((k) => w.snap.equipment.includes(k)));
  if (f.muscles.length) m.set('muscles', (w) => f.muscles.some((k) => w.facets.muscles.includes(k)));
  if (f.tag) m.set('tag', (w) => w.snap.tags.some((x) => x.toLowerCase() === f.tag!.toLowerCase()));
  if (f.lowImpact) m.set('lowImpact', (w) => w.facets.lowImpact);
  if (f.favorites) m.set('favorites', (w) => w.c.isFavorite);
  if (f.recent) m.set('recent', (w) => !!w.facets.lastDone && x.now - w.facets.lastDone < RECENT);
  if (f.shortlist) m.set('shortlist', (w) => x.shortlist.has(w.c.id));
  if (f.source !== 'all') m.set('source', (w) => (f.source === 'journeys' ? !w.facets.journeys.includes('none') : (f.source === 'mine') === !w.c.templateKey));
  return m;
}
export const pickFilterCount = (f: PickFilters) => [...tests({ ...f, fits: false }, { shortlist: new Set(), now: 0 }).keys()].length;

export interface PickResult {
  list: Candidate[];
  /** Nothing found: how many there would be without one of the filters, most first. */
  without: { key: PickKey; n: number }[];
}

/** `found` = the search result, best match first; missing = no search. */
export function findWorkouts(all: Candidate[], f: PickFilters, x: PickContext, found?: string[]): PickResult {
  const m = tests(f, x);
  const place = found && new Map(found.map((id, i) => [id, i]));
  const pool = place ? all.filter((w) => place.has(w.c.id)) : all;
  const list = pool.filter((w) => [...m.values()].every((ok) => ok(w)));
  const without = list.length ? [] : [...m.keys()].map((key) => ({ key, n: pool.filter((w) => [...m].every(([k, ok]) => k === key || ok(w))).length })).filter((r) => r.n > 0).sort((a, b) => b.n - a.n);
  const name = (a: Candidate, b: Candidate) => a.snap.name.localeCompare(b.snap.name, 'en', { numeric: true }) || a.c.id.localeCompare(b.c.id);
  const again = (w: Candidate) => Number(!!w.facets.lastDone && x.now - w.facets.lastDone < REPEAT);
  const best = (a: Candidate, b: Candidate) => {
    if (place && place.get(a.c.id) !== place.get(b.c.id)) return place.get(a.c.id)! - place.get(b.c.id)!;
    return again(a) - again(b) || Number(b.c.isFavorite) - Number(a.c.isFavorite) || (x.level ? Number(b.snap.level === x.level) - Number(a.snap.level === x.level) : 0)
      // The one that uses the window best first.
      || (x.seconds !== undefined && x.seconds <= 3 * 3600 ? b.snap.seconds - a.snap.seconds : 0) || name(a, b);
  };
  const by = { best, name, shortest: (a: Candidate, b: Candidate) => a.snap.seconds - b.snap.seconds || name(a, b), longest: (a: Candidate, b: Candidate) => b.snap.seconds - a.snap.seconds || name(a, b) }[f.sort];
  return { list: list.sort(by), without };
}

/** The filters without one of them. */
export function dropFilter(f: PickFilters, key: PickKey): PickFilters {
  if (key === 'length') return { ...f, min: undefined, max: undefined };
  if (key === 'have' || key === 'tag') return { ...f, [key]: undefined };
  return { ...f, [key]: NO_PICK_FILTERS[key], ...(key === 'fits' && { fits: false }) };
}
