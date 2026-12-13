import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';

export const useExercises = () => useLiveQuery(() => db.exercises.toArray(), [], undefined);
export const useExercise = (id: string | undefined) => useLiveQuery(() => (id ? db.exercises.get(id) : undefined), [id]);
export const useEquipment = () =>
  useLiveQuery(async () => (await db.equipment.orderBy('id').toArray()).filter((e) => !e.deletedAt).sort((a, b) => a.sortOrder - b.sortOrder), [], undefined);
export const useCategories = () => useLiveQuery(() => db.categories.toArray(), [], undefined);
