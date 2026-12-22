import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { definitions, joinJourneys, loadJourney } from './guidedRepo';

export const useExercises = () => useLiveQuery(() => db.exercises.toArray(), [], undefined);
export const useExercise = (id: string | undefined) => useLiveQuery(() => (id ? db.exercises.get(id) : undefined), [id]);
export const useEquipment = () =>
  useLiveQuery(async () => (await db.equipment.orderBy('id').toArray()).filter((e) => !e.deletedAt).sort((a, b) => a.sortOrder - b.sortOrder), [], undefined);
export const useCategories = () =>
  useLiveQuery(async () => (await db.categories.toArray()).filter((c) => !c.deletedAt).sort((a, b) => a.sortOrder - b.sortOrder), [], undefined);

export const useCircuits = () =>
  useLiveQuery(async () => (await db.circuits.orderBy('updatedAt').reverse().toArray()).filter((c) => !c.deletedAt), [], undefined);
export const useCircuit = (id: string | undefined) => useLiveQuery(() => (id ? db.circuits.get(id) : undefined), [id]);
export const useFolders = () =>
  useLiveQuery(async () => (await db.folders.orderBy('sortOrder').toArray()).filter((f) => !f.deletedAt), [], undefined);

/** Map of all exercises by id, for builders and summaries. */
export const useExerciseMap = () =>
  useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e])), [], undefined);

export const useSettings = () => useLiveQuery(() => db.settings.get('settings'), []);

export const useSessions = () =>
  useLiveQuery(async () => (await db.sessions.orderBy('startedAt').reverse().toArray()).filter((s) => !s.deletedAt), [], undefined);
export const useSession = (id: string | undefined) => useLiveQuery(() => (id ? db.sessions.get(id) : undefined), [id]);

export const useJourneys = () =>
  useLiveQuery(async () => joinJourneys((await db.journeys.orderBy('updatedAt').reverse().toArray()).filter((j) => !j.deletedAt)), [], undefined);
export const useJourney = (id: string | undefined) => useLiveQuery(() => (id ? loadJourney(id) : undefined), [id]);
/** Guided journeys: the shipped ones and those made on this phone. */
export const useDefinitions = () => useLiveQuery(definitions, []);

/** Every scheduled workout that isn't removed. */
export const useSchedule = () => useLiveQuery(() => db.schedule.filter((e) => !e.deletedAt).toArray(), []);
