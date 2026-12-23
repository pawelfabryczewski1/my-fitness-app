import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { EMPTY_FILTERS, type LibraryFilters } from '../domain/search/search';

interface LibraryState {
  query: string;
  filters: LibraryFilters;
  recentIds: string[];
  setQuery: (q: string) => void;
  setFilters: (f: LibraryFilters) => void;
  toggle: <K extends 'regions' | 'types' | 'areas' | 'equipment' | 'difficulty'>(group: K, value: NonNullable<LibraryFilters[K]>[number]) => void;
  clearFilters: () => void;
  markViewed: (id: string) => void;
}

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set) => ({
      query: '',
      filters: EMPTY_FILTERS,
      recentIds: [],
      setQuery: (query) => set({ query }),
      setFilters: (filters) => set({ filters }),
      toggle: (group, value) =>
        set((s) => {
          const list = (s.filters[group] ?? []) as string[];
          const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
          return { filters: { ...s.filters, [group]: next } };
        }),
      clearFilters: () => set((s) => ({ filters: { ...EMPTY_FILTERS, onlyAvailable: s.filters.onlyAvailable } })),
      markViewed: (id) => set((s) => ({ recentIds: [id, ...s.recentIds.filter((x) => x !== id)].slice(0, 8) })),
    }),
    { name: 'library-ui', partialize: (s) => ({ filters: s.filters, recentIds: s.recentIds }) },
  ),
);
