import type { Category, CategoryGroup } from './types';

/**
 * Muscles share the categories table with body regions and types, but names
 * overlap (chest, biceps, glutes...), so their keys carry a "muscle." prefix.
 * Exercises store the bare value.
 */
export const MUSCLE_PREFIX = 'muscle.';
export const categoryKey = (group: CategoryGroup, value: string) => (group === 'muscle' ? MUSCLE_PREFIX + value : value);
export const categoryValue = (c: Pick<Category, 'group' | 'key'>) => (c.group === 'muscle' && c.key.startsWith(MUSCLE_PREFIX) ? c.key.slice(MUSCLE_PREFIX.length) : c.key);
