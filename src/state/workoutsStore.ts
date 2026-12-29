import { create } from 'zustand';
import { NO_FILTERS, type FilterGroup, type WorkoutFilters } from '../domain/search/workoutFilters';
import { WORKOUT_SORTS, type WorkoutSort } from '../domain/search/workoutSort';

export const WORKOUT_VIEWS = ['compact', 'list', 'grid'] as const;
export type WorkoutView = (typeof WORKOUT_VIEWS)[number];
/** Minutes offered for "time you have" and the length filter. */
export const TIME_CHOICES = [10, 15, 20, 30, 45, 60];

interface Prefs { view: WorkoutView; sort: WorkoutSort; /** Time you have today. */ minutes: number }

interface WorkoutsState extends Prefs {
  query: string;
  /** While searching, the best match comes first until you pick another order. */
  bestFirst: boolean;
  filters: WorkoutFilters;
  /** Page with picture cards: show the list instead of the cards. */
  showList: boolean;
  setQuery: (q: string) => void;
  setBestFirst: (on: boolean) => void;
  setFilters: (f: Partial<WorkoutFilters>) => void;
  toggle: (group: FilterGroup, value: string) => void;
  setPrefs: (p: Partial<Prefs>) => void;
  setShowList: (on: boolean) => void;
  clearFilters: () => void;
  /** Search and filters. */
  clear: () => void;
}

const PREFS_KEY = 'workouts-view';
function readPrefs(): Prefs {
  let p: Partial<Prefs> | null = null;
  try { p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as Partial<Prefs> | null; } catch { /* broken value: use the defaults */ }
  return {
    view: WORKOUT_VIEWS.find((v) => v === p?.view) ?? 'list',
    sort: WORKOUT_SORTS.find((s) => s === p?.sort) ?? 'changed',
    minutes: TIME_CHOICES.find((m) => m === p?.minutes) ?? 30,
  };
}

/**
 * The Workouts page. Search and filters last while the app is open, so opening a workout and coming back
 * doesn't lose them; view, sorting and your usual time are remembered, and saved in your account.
 */
export const useWorkoutsStore = create<WorkoutsState>()((set, get) => ({
  query: '',
  bestFirst: true,
  filters: NO_FILTERS,
  showList: false,
  ...readPrefs(),
  setQuery: (query) => set(query.trim() ? { query } : { query, bestFirst: true }),
  setBestFirst: (bestFirst) => set({ bestFirst }),
  setFilters: (f) => set((s) => ({ filters: { ...s.filters, ...f } })),
  toggle: (group, value) => set((s) => {
    const now = s.filters[group];
    return { filters: { ...s.filters, [group]: now.includes(value) ? now.filter((v) => v !== value) : [...now, value] } };
  }),
  setPrefs: (p) => {
    set(p);
    const { view, sort, minutes } = get();
    localStorage.setItem(PREFS_KEY, JSON.stringify({ view, sort, minutes }));
  },
  setShowList: (showList) => set({ showList }),
  clearFilters: () => set({ filters: NO_FILTERS }),
  clear: () => set({ query: '', bestFirst: true, filters: NO_FILTERS }),
}));

// Another tab, or another browser through the account, changed how you like this page.
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === PREFS_KEY) useWorkoutsStore.setState(readPrefs()); });
