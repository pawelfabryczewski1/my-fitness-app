import { create } from 'zustand';
import { WORKOUT_SORTS, type WorkoutSort } from '../domain/search/workoutSort';

/** 'all', 'none' (in no folder) or a folder id. */
export type FolderFilter = string;
export type WorkoutView = 'list' | 'grid';
/** Minutes offered for "time you have" and the length filter. */
export const TIME_CHOICES = [10, 15, 20, 30, 45, 60];

interface Prefs { view: WorkoutView; sort: WorkoutSort; /** Time you have today. */ minutes: number }

interface WorkoutsState extends Prefs {
  query: string;
  folderId: FolderFilter;
  favoritesOnly: boolean;
  /** OR within the group, like journeys ('none' = in no journey). */
  tags: string[];
  journeys: string[];
  /** Difficulty levels, any of them. */
  levels: string[];
  /** Only workouts that fit in this many minutes. */
  maxMinutes?: number;
  setQuery: (q: string) => void;
  setFolder: (f: FolderFilter) => void;
  toggleFavorites: () => void;
  toggle: (group: 'tags' | 'journeys' | 'levels', value: string) => void;
  setMaxMinutes: (m: number | undefined) => void;
  setPrefs: (p: Partial<Prefs>) => void;
  clear: () => void;
}

const EMPTY = { query: '', folderId: 'all', favoritesOnly: false, tags: [] as string[], journeys: [] as string[], levels: [] as string[], maxMinutes: undefined };

const PREFS_KEY = 'workouts-view';
function readPrefs(): Prefs {
  let p: Partial<Prefs> | null = null;
  try { p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as Partial<Prefs> | null; } catch { /* broken value: use the defaults */ }
  return {
    view: p?.view === 'grid' ? 'grid' : 'list',
    sort: WORKOUT_SORTS.find((s) => s === p?.sort) ?? 'changed',
    minutes: TIME_CHOICES.find((m) => m === p?.minutes) ?? 30,
  };
}

/**
 * The Workouts page. Search and filters last while the app is open, so opening a workout and coming back
 * doesn't lose them; view, sorting and your usual time are remembered on this phone.
 */
export const useWorkoutsStore = create<WorkoutsState>()((set, get) => ({
  ...EMPTY,
  ...readPrefs(),
  setQuery: (query) => set({ query }),
  setFolder: (folderId) => set({ folderId }),
  toggleFavorites: () => set((s) => ({ favoritesOnly: !s.favoritesOnly })),
  toggle: (group, value) => set((s) => ({ [group]: s[group].includes(value) ? s[group].filter((v) => v !== value) : [...s[group], value] })),
  setMaxMinutes: (maxMinutes) => set({ maxMinutes }),
  setPrefs: (p) => {
    set(p);
    const { view, sort, minutes } = get();
    localStorage.setItem(PREFS_KEY, JSON.stringify({ view, sort, minutes }));
  },
  clear: () => set(EMPTY),
}));
