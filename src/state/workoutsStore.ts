import { create } from 'zustand';

/** 'all', 'none' (in no folder) or a folder id. */
export type FolderFilter = string;

interface WorkoutsState {
  query: string;
  folderId: FolderFilter;
  favoritesOnly: boolean;
  /** OR within the group, like journeys ('none' = in no journey). */
  tags: string[];
  journeys: string[];
  setQuery: (q: string) => void;
  setFolder: (f: FolderFilter) => void;
  toggleFavorites: () => void;
  toggle: (group: 'tags' | 'journeys', value: string) => void;
  clear: () => void;
}

const EMPTY = { query: '', folderId: 'all', favoritesOnly: false, tags: [] as string[], journeys: [] as string[] };

/** Search and filters on the Workouts page. Kept while the app is open, so opening a workout and coming back doesn't lose them. */
export const useWorkoutsStore = create<WorkoutsState>()((set) => ({
  ...EMPTY,
  setQuery: (query) => set({ query }),
  setFolder: (folderId) => set({ folderId }),
  toggleFavorites: () => set((s) => ({ favoritesOnly: !s.favoritesOnly })),
  toggle: (group, value) => set((s) => ({ [group]: s[group].includes(value) ? s[group].filter((v) => v !== value) : [...s[group], value] })),
  clear: () => set(EMPTY),
}));
