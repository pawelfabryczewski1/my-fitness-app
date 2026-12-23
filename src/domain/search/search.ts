import { classOf } from '../balance/analysis';
import type { Dimension } from '../balance/taxonomy';
import Fuse from 'fuse.js';
import type { Difficulty, Exercise } from '../types';

export interface LibraryFilters {
  regions: string[]; // OR within the group
  types: string[];
  /** Main training area (domain/balance). Missing = any; older saved filters don't have it. */
  areas?: Dimension[];
  equipment: string[];
  difficulty: Difficulty[];
  favoritesOnly: boolean;
  onlyAvailable: boolean;
}

export const EMPTY_FILTERS: LibraryFilters = {
  regions: [],
  types: [],
  equipment: [],
  difficulty: [],
  favoritesOnly: false,
  onlyAvailable: false,
};

export function activeFilterCount(f: LibraryFilters): number {
  return f.regions.length + f.types.length + (f.areas?.length ?? 0) + f.equipment.length + f.difficulty.length + (f.favoritesOnly ? 1 : 0) + (f.onlyAvailable ? 1 : 0);
}

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const intersects = (a: string[], b: string[]) => a.some((x) => b.includes(x));

/** Category / equipment / favourite filters. Groups are ANDed, values inside a group are ORed. */
export function matchesFilters(ex: Exercise, f: LibraryFilters, availableEquipment: Set<string>): boolean {
  if (ex.deletedAt) return false;
  if (f.favoritesOnly && !ex.isFavorite) return false;
  if (f.regions.length && !intersects(ex.categoryKeys, f.regions)) return false;
  if (f.types.length && !intersects(ex.categoryKeys, f.types)) return false;
  if (f.areas?.length && !f.areas.includes(classOf(ex).main)) return false;
  if (f.equipment.length && !intersects(ex.equipmentKeys, f.equipment)) return false;
  if (f.difficulty.length && !f.difficulty.includes(ex.difficulty)) return false;
  if (f.onlyAvailable && !ex.equipmentKeys.every((k) => availableEquipment.has(k))) return false;
  return true;
}

/**
 * Search with direct matches first (name or alias contains every word of the query),
 * then fuzzy matches that tolerate typos ("bulgarain" finds Bulgarian Split Squat).
 */
export function searchExercises(
  all: Exercise[],
  query: string,
  filters: LibraryFilters,
  availableEquipment: Set<string>,
): Exercise[] {
  const pool = all.filter((ex) => matchesFilters(ex, filters, availableEquipment));
  // "#pushups" or "#hiit": everything with that type or body region.
  if (query.trim().startsWith('#')) {
    const tag = query.trim().slice(1).toLowerCase().replace(/[^a-z0-9]/g, '');
    if (tag) return pool.filter((ex) => ex.categoryKeys.some((k) => k.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(tag))).sort((a, b) => a.name.localeCompare(b.name));
  }
  const q = normalize(query);
  if (!q) return [...pool].sort((a, b) => a.name.localeCompare(b.name));

  const words = q.split(' ');
  const haystack = (ex: Exercise) => [ex.name, ...ex.aliases].map(normalize);
  const scoreDirect = (ex: Exercise): number => {
    const texts = haystack(ex);
    if (texts.some((t) => t === q)) return 0; // exact name or alias
    if (texts[0].startsWith(q)) return 1; // name prefix beats alias prefix
    if (texts.some((t) => t.startsWith(q))) return 1.5;
    if (texts.some((t) => words.every((w) => t.split(' ').some((tw) => tw.startsWith(w))))) return 2;
    if (texts.some((t) => t.includes(q))) return 3;
    return -1;
  };

  const scored = pool.map((ex) => ({ ex, s: scoreDirect(ex) })).filter((x) => x.s >= 0);
  // A short query found in the middle of a word ("rdl" in "hurdle") is noise when word matches exist.
  const shortAndWordHits = q.length < 4 && scored.some((x) => x.s < 3);
  const direct = scored
    .filter((x) => !shortAndWordHits || x.s < 3)
    .sort((a, b) => a.s - b.s || a.ex.name.localeCompare(b.ex.name))
    .map((x) => x.ex);

  // Short queries like "rdl" or "ohp" are abbreviations: fuzzy matching them only adds noise.
  if (q.length < 4 && direct.length > 0) return direct;

  const seen = new Set(direct.map((x) => x.id));
  const fuse = new Fuse(pool, {
    keys: [
      { name: 'name', weight: 2 },
      { name: 'aliases', weight: 1.5 },
      { name: 'primaryMuscles', weight: 0.5 },
    ],
    threshold: 0.3,
    ignoreLocation: true,
    getFn: (obj, path) => {
      const v = Fuse.config.getFn(obj, path);
      return Array.isArray(v) ? v.map((x) => normalize(String(x))) : normalize(String(v ?? ''));
    },
  });
  const fuzzy = fuse
    .search(q)
    .map((r) => r.item)
    .filter((ex) => !seen.has(ex.id));

  return [...direct, ...fuzzy];
}
