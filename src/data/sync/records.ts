// What of each record goes to the account, and how two versions of one record become one. No network in here.
import { CATEGORY_SEEDS, EQUIPMENT_SEEDS } from '../seed/taxonomy';
import { EXERCISE_SEEDS } from '../seed/exercises';
import { DEFAULT_SETTINGS } from '../seed/seedDb';
import type { Category, Equipment, Exercise, Settings } from '../../domain/types';

export type Data = Record<string, unknown>;

/** In this order they are written, so a folder is there before its workouts. */
export const STORES = ['folders', 'circuits', 'journeys', 'journeyDefs', 'categories', 'equipment', 'exercises', 'explainerEdits', 'explainerSuggestions',
  'sessions', 'assessments', 'schedule', 'commitments', 'savedWeeks', 'questDefs', 'quests', 'activities', 'settings', 'prefs', 'media'] as const;
export type Store = (typeof STORES)[number];
/** The ones that are database tables with ordinary records. `prefs` lives in local storage, `media` has files. */
export const TABLES = STORES.filter((s) => s !== 'prefs' && s !== 'media') as Exclude<Store, 'prefs' | 'media'>[];

/** JSON with sorted keys, so equal content is an equal text, whoever wrote it (the server reorders keys). */
export function canon(x: unknown): string {
  return JSON.stringify(x, (_, v: unknown) => (v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).filter(([, y]) => y !== undefined).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : v)) ?? 'null';
}

/** Characters PostgreSQL can't store in JSON. */
export function clean<T>(x: T): T {
  // Whole pairs stay, halves go. No lookbehind: iPhones before iOS 16.4 can't read the file at all with one in it.
  if (typeof x === 'string') return x.replace(/\u0000|[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (c) => (c.length === 2 ? c : '')) as T;
  if (Array.isArray(x)) return x.map(clean) as T;
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [clean(k), clean(v)])) as T;
  return x;
}

// ---------- settings ----------

/** Belongs to this browser: what was added to its database, its voices, TV, calendar link and push reminders. */
const DEVICE_ONLY = ['id', 'seedVersion', 'presetsAdded', 'journeysAdded', 'journeyUpdatesDone', 'adminMode', 'calendarSync', 'tv', 'voiceName', 'planChange'] as const satisfies (keyof Settings)[];
const without = (x: object, keys: readonly string[]): Data => Object.fromEntries(Object.entries(x).filter(([k, v]) => v !== undefined && !keys.includes(k)));
const pick = (x: object, keys: readonly string[]): Data => Object.fromEntries(Object.entries(x).filter(([k, v]) => v !== undefined && keys.includes(k)));
const PRISTINE = canon(without(DEFAULT_SETTINGS, DEVICE_ONLY));
/** Nobody changed a setting yet. */
export const isPristine = (settings: Data) => canon(settings) === PRISTINE;

// ---------- to and from the account ----------

const categorySeeds = new Map(CATEGORY_SEEDS.map((c) => [c.key, c]));
const equipmentSeeds = new Map(EQUIPMENT_SEEDS.map((e) => [e.key, e]));

/** What goes to the account. Undefined = nothing: built-in content nobody changed is in the app already. */
export function encode(store: Store, rec: object): Data | undefined {
  if (store === 'settings') return without(rec, DEVICE_ONLY);
  if (store === 'exercises') {
    const e = rec as Exercise;
    if (e.isCustom) return without(e, []);
    const own = { ...(e.isFavorite && { isFavorite: true }), ...(e.lastUsedAt && { lastUsedAt: e.lastUsedAt }),
      ...(e.musclesEdited && { musclesEdited: true, primaryMuscles: e.primaryMuscles, secondaryMuscles: e.secondaryMuscles }) };
    return Object.keys(own).length ? { ...own, builtin: true } : undefined;
  }
  if (store === 'categories' && !(rec as Category).isCustom) {
    const c = rec as Category;
    return c.label === categorySeeds.get(c.key)?.label ? undefined : { label: c.label, builtin: true };
  }
  if (store === 'equipment' && !(rec as Equipment).isCustom) {
    const e = rec as Equipment;
    return e.available && e.label === equipmentSeeds.get(e.key)?.label ? undefined : { label: e.label, available: e.available, builtin: true };
  }
  return without(rec, []);
}

/**
 * The record to keep here. `data` null = deleted in the account.
 * 'delete' = remove it, 'wait' = built-in content this version of the app doesn't have yet.
 */
export function decode(store: Store, id: string, data: Data | null, local: object | undefined): object | 'delete' | 'wait' {
  if (store === 'settings') return data ? { ...data, ...pick(local ?? DEFAULT_SETTINGS, DEVICE_ONLY), id: 'settings' } : (local ?? DEFAULT_SETTINGS);
  const shared = store === 'exercises' || store === 'categories' || store === 'equipment';
  const builtin = shared && (data ? data.builtin === true : !!local && !(local as Exercise).isCustom);
  if (!builtin) return data ? { ...data, id } : 'delete';
  if (!local) return 'wait';
  if (store === 'exercises') {
    const { isFavorite, lastUsedAt, musclesEdited, primaryMuscles, secondaryMuscles } = (data ?? {}) as Partial<Exercise>;
    const muscles = musclesEdited ? { primaryMuscles, secondaryMuscles } : (local as Exercise).musclesEdited ? pick(EXERCISE_SEEDS.find((x) => x.id === id) ?? {}, ['primaryMuscles', 'secondaryMuscles']) : {};
    return { ...local, isFavorite: !!isFavorite, lastUsedAt, musclesEdited, ...muscles };
  }
  const key = (local as Category).key;
  if (store === 'categories') return { ...local, label: data?.label ?? categorySeeds.get(key)?.label };
  return { ...local, label: data?.label ?? equipmentSeeds.get(key)?.label, available: data?.available ?? true };
}

// ---------- two versions ----------

const at = (d: Data) => (typeof d.updatedAt === 'number' ? d.updatedAt : 0);
/** Ready-made content as it was added, never changed by hand. */
export const untouched = (d: Data) => d.createdAt === d.updatedAt && !d.deletedAt;

/** Both sides changed since they last agreed on `base`: field by field, and the newer change where both touched the same one. */
export function merge(base: Data, local: Data, remote: Data): Data {
  const localWins = at(local) >= at(remote);
  const out: Data = {};
  for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const [b, l, r] = [canon(base[k]), canon(local[k]), canon(remote[k])];
    const v = l === r || r === b ? local[k] : l === b ? remote[k] : k === 'updatedAt' ? Math.max(at(local), at(remote)) : localWins ? local[k] : remote[k];
    if (v !== undefined) out[k] = v;
  }
  return out;
}

/** The same record on both sides, which never met before. */
export function mergeFirst(store: Store, local: Data, remote: Data): Data {
  if (store === 'settings') return isPristine(remote) ? local : remote;
  if (store === 'exercises' && remote.builtin) {
    const last = Math.max(Number(local.lastUsedAt) || 0, Number(remote.lastUsedAt) || 0);
    return { ...local, ...remote, ...(last && { lastUsedAt: last }) };
  }
  if (store === 'prefs' || remote.builtin || untouched(local)) return remote;
  return at(local) > at(remote) ? local : remote;
}
