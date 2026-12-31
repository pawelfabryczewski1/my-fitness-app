import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { READY_MADE } from '../domain/quests/readyMade';
import { definitions, joinJourneys, loadJourney } from './guidedRepo';

export const useExercises = () => useLiveQuery(() => db.exercises.toArray(), [], undefined);
/** One row by id: undefined while loading, null when there is none. */
const useOne = <T>(id: string | undefined, get: (id: string) => Promise<T | undefined>) => useLiveQuery(async () => (id ? (await get(id)) ?? null : null), [id]);

export const useExercise = (id: string | undefined) => useOne(id, (x) => db.exercises.get(x));
export const useEquipment = () =>
  useLiveQuery(async () => (await db.equipment.orderBy('id').toArray()).filter((e) => !e.deletedAt).sort((a, b) => a.sortOrder - b.sortOrder), [], undefined);
export const useCategories = () =>
  useLiveQuery(async () => (await db.categories.toArray()).filter((c) => !c.deletedAt).sort((a, b) => a.sortOrder - b.sortOrder), [], undefined);

export const useCircuits = () =>
  useLiveQuery(async () => (await db.circuits.orderBy('updatedAt').reverse().toArray()).filter((c) => !c.deletedAt), [], undefined);
export const useCircuit = (id: string | undefined) => useOne(id, (x) => db.circuits.get(x));
export const useFolders = () =>
  useLiveQuery(async () => (await db.folders.orderBy('sortOrder').toArray()).filter((f) => !f.deletedAt), [], undefined);

/** Map of all exercises by id, for builders and summaries. */
export const useExerciseMap = () =>
  useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e])), [], undefined);

export const useSettings = () => useLiveQuery(() => db.settings.get('settings'), []);

export const useSessions = () =>
  useLiveQuery(async () => (await db.sessions.orderBy('startedAt').reverse().toArray()).filter((s) => !s.deletedAt), [], undefined);
export const useSession = (id: string | undefined) => useOne(id, (x) => db.sessions.get(x));

export const useJourneys = () =>
  useLiveQuery(async () => joinJourneys((await db.journeys.orderBy('updatedAt').reverse().toArray()).filter((j) => !j.deletedAt)), [], undefined);
export const useJourney = (id: string | undefined) => useOne(id, loadJourney);
/** Guided journeys: the shipped ones and those made on this phone. */
export const useDefinitions = () => useLiveQuery(definitions, []);

/** Training elsewhere, games and busy time. */
export const useCommitments = () => useLiveQuery(() => db.commitments.filter((c) => !c.deletedAt).toArray(), []);
export const useSavedWeeks = () => useLiveQuery(async () => (await db.savedWeeks.toArray()).filter((w) => !w.deletedAt).sort((a, b) => a.name.localeCompare(b.name)), []);

/** Every scheduled workout that isn't removed. */
export const useSchedule = () => useLiveQuery(() => db.schedule.filter((e) => !e.deletedAt).toArray(), []);

/** Every challenge and quest there is, ready-made and your own (removed ones too, since you may still take part in one), the ones you take part in, and activity added by hand. */
export const useQuestData = () =>
  useLiveQuery(async () => {
    const [own, quests, activities] = await Promise.all([db.questDefs.toArray(), db.quests.filter((q) => !q.deletedAt).toArray(), db.activities.filter((a) => !a.deletedAt).toArray()]);
    return { defs: new Map([...READY_MADE, ...own].map((d) => [d.id, d])), quests, activities };
  }, []);
