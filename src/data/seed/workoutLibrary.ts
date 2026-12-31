import type { FitnessDB } from '../db';
import type { Folder } from '../../domain/types';
import { circuitFromLibrary, type WorkoutLibrary } from '../../domain/templates/library';
import { DEFAULT_SETTINGS } from './seedDb';

/** In `settings.presetsAdded` once the library is in. A new edition with more workouts needs a new key. */
export const LIBRARY_KEY = 'library-la40-1';

// In its own file, read only by a browser that doesn't have these workouts yet.
export const loadLibrary = async (): Promise<WorkoutLibrary> => (await import('./workoutLibrary.json')).default as unknown as WorkoutLibrary;

export const folderKey = (name: string) => `fld_${name.toLowerCase().replace(/\W+/g, '_')}`;

/**
 * Adds the workout library once (D175). One that is there already, also a deleted one that came with the account, is left alone.
 * Without a connection it fails and is tried again at the next start.
 */
export async function ensureWorkoutLibrary(db: FitnessDB, now = Date.now()): Promise<void> {
  if ((await db.settings.get('settings'))?.presetsAdded?.includes(LIBRARY_KEY)) return;
  const lib = await loadLibrary();
  await db.transaction('rw', [db.settings, db.circuits, db.folders, db.exercises], async () => {
    const settings = (await db.settings.get('settings')) ?? { ...DEFAULT_SETTINGS };
    if (settings.presetsAdded?.includes(LIBRARY_KEY)) return; // another tab was first
    const all = await db.folders.toArray();
    const live = all.filter((f) => !f.deletedAt);
    /** By name, or the ready-made folder under the name you gave it. A folder you deleted doesn't come back. */
    const folderIds: (string | undefined)[] = [];
    for (const name of lib.folders) {
      const id = folderKey(name);
      let f: Folder | undefined = live.find((x) => x.name.trim().toLowerCase() === name.toLowerCase()) ?? all.find((x) => x.id === id);
      if (!f) {
        f = { id, name, sortOrder: live.length, createdAt: now, updatedAt: now };
        await db.folders.add(f);
        live.push(f);
      }
      folderIds.push(f.deletedAt ? undefined : f.id);
    }
    const exercises = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
    const here = new Set(await db.circuits.toCollection().primaryKeys());
    await db.circuits.bulkAdd(lib.workouts.filter((w) => !here.has(`tpl_${w.id}`)).map((w) => circuitFromLibrary(lib, w, (id) => exercises.get(id), folderIds[w.folder])));
    await db.settings.put({ ...DEFAULT_SETTINGS, ...settings, presetsAdded: [...(settings.presetsAdded ?? []), LIBRARY_KEY] });
  });
}
