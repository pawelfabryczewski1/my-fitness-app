import { ulid } from 'ulid';
import { db } from './db';
import type { Equipment } from '../domain/types';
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
