import { useMemo } from 'react';
import { useCategories } from '../../data/hooks';
import { muscleGroups } from '../../domain/muscles/taxonomy';

/** The map's muscle groups plus muscles added in Settings. */
export function useGroups() {
  const categories = useCategories();
  return useMemo(() => muscleGroups(categories), [categories]);
}
