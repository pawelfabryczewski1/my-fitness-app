import type { FitnessDB } from '../db';
import { PRESET_TEMPLATES } from '../../domain/templates/presets';
import { circuitFromTemplate } from '../../domain/templates/templates';
import { DEFAULT_SETTINGS } from './seedDb';

export const PRESET_FOLDER = 'Ready-made';

/** Adds each ready-made circuit once, into a "Ready-made" folder. Deleted ones are not re-added. */
export async function ensurePresetCircuits(db: FitnessDB, now = Date.now()): Promise<void> {
  await db.transaction('rw', [db.settings, db.circuits, db.folders, db.exercises], async () => {
    const settings = (await db.settings.get('settings')) ?? { ...DEFAULT_SETTINGS };
    const done = new Set(settings.presetsAdded ?? []);
    const todo = PRESET_TEMPLATES.filter((p) => !done.has(p.key));
    if (!todo.length) return;
    const folders = await db.folders.toArray();
    let folder = folders.find((f) => !f.deletedAt && f.name === PRESET_FOLDER);
    if (!folder) {
      folder = { id: `fld_ready_made_${now}`, name: PRESET_FOLDER, sortOrder: folders.length, createdAt: now, updatedAt: now };
      await db.folders.add(folder);
    }
    const exercises = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
    for (const [i, p] of todo.entries()) {
      const c = circuitFromTemplate(p, (id) => exercises.get(id), now + todo.length - i); // newest first in the list, so ABS-01 ends up on top
      await db.circuits.add({ ...c, folderId: folder.id });
      done.add(p.key);
    }
    await db.settings.put({ ...DEFAULT_SETTINGS, ...settings, presetsAdded: [...done] });
  });
}
