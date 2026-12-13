import { ulid } from 'ulid';
import { db } from './db';
import type { Circuit, Equipment, Folder, Settings, WorkoutSession } from '../domain/types';
import { duplicateCircuit } from '../domain/circuit/factory';
import { slugify } from './seed/exercises/build';

export const exercisesRepo = {
  async toggleFavorite(id: string) {
    const ex = await db.exercises.get(id);
    if (ex) await db.exercises.update(id, { isFavorite: !ex.isFavorite, updatedAt: Date.now() });
  },
};

export const equipmentRepo = {
  async setAvailable(id: string, available: boolean) {
    await db.equipment.update(id, { available, updatedAt: Date.now() });
  },
  async rename(id: string, label: string) {
    const clean = label.trim();
    if (clean) await db.equipment.update(id, { label: clean, updatedAt: Date.now() });
  },
  async add(label: string): Promise<Equipment | undefined> {
    const clean = label.trim();
    if (!clean) return;
    let key = slugify(clean).replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase()) || 'custom';
    while (await db.equipment.where('key').equals(key).first()) key = `${key}_${Math.floor(Math.random() * 1000)}`;
    const now = Date.now();
    const count = await db.equipment.count();
    const item: Equipment = {
      id: ulid(),
      key,
      label: clean,
      icon: clean.slice(0, 2).toUpperCase(),
      available: true,
      isCustom: true,
      sortOrder: count,
      createdAt: now,
      updatedAt: now,
    };
    await db.equipment.add(item);
    return item;
  },
  /** Only custom equipment can be removed (soft delete); built-ins are unticked instead. */
  async remove(id: string) {
    const item = await db.equipment.get(id);
    if (item?.isCustom) await db.equipment.update(id, { deletedAt: Date.now(), available: false, updatedAt: Date.now() });
  },
};

// ---------- circuits ----------

export const circuitsRepo = {
  async save(c: Circuit) {
    await db.circuits.put({ ...c, updatedAt: Date.now() });
  },
  async duplicate(id: string): Promise<Circuit | undefined> {
    const c = await db.circuits.get(id);
    if (!c) return;
    const copy = duplicateCircuit(c);
    await db.circuits.add(copy);
    return copy;
  },
  async remove(id: string) {
    await db.circuits.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
  },
  async toggleFavorite(id: string) {
    const c = await db.circuits.get(id);
    if (c) await db.circuits.update(id, { isFavorite: !c.isFavorite, updatedAt: Date.now() });
  },
};

export const foldersRepo = {
  async add(name: string): Promise<Folder | undefined> {
    const clean = name.trim();
    if (!clean) return;
    const now = Date.now();
    const f: Folder = { id: ulid(), name: clean, sortOrder: await db.folders.count(), createdAt: now, updatedAt: now };
    await db.folders.add(f);
    return f;
  },
  async rename(id: string, name: string) {
    if (name.trim()) await db.folders.update(id, { name: name.trim(), updatedAt: Date.now() });
  },
  /** Removes the folder; its circuits move back to "All". */
  async remove(id: string) {
    await db.transaction('rw', db.folders, db.circuits, async () => {
      await db.folders.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
      await db.circuits.where('folderId').equals(id).modify({ folderId: undefined });
    });
  },
};

// ---------- settings & sessions ----------

export const settingsRepo = {
  async update(patch: Partial<Omit<Settings, 'id'>>) {
    await db.settings.update('settings', patch);
  },
};

export const sessionsRepo = {
  async save(s: WorkoutSession) {
    await db.transaction('rw', db.sessions, db.exercises, async () => {
      await db.sessions.put(s);
      const used = [...new Set(s.sets.filter((x) => x.status === 'completed').map((x) => x.exerciseId))];
      for (const id of used) await db.exercises.update(id, { lastUsedAt: s.endedAt });
    });
  },
};
