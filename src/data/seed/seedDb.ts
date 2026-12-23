import type { FitnessDB } from '../db';
import type { Exercise, Settings } from '../../domain/types';
import { CATEGORY_SEEDS, EQUIPMENT_SEEDS } from './taxonomy';
import { EXERCISE_SEEDS, SEED_VERSION } from './exercises';

export const DEFAULT_SETTINGS: Settings = {
  id: 'settings',
  units: 'kg',
  language: 'en',
  sound: true,
  voice: true,
  vibration: true,
  countdownBeeps: 3,
  cueAudioMode: 'mix',
  animationSpeed: 1,
  syncAnimationToTempo: false,
  onlyAvailableEquipment: false,
  seedVersion: 0,
};

/**
 * Inserts or refreshes built-in data. Safe to run on every launch:
 * - first launch: writes everything;
 * - seed version bump: updates built-in exercises but keeps your favourites
 *   and recent use, and never touches custom exercises or your equipment choices.
 */
export async function ensureSeeded(db: FitnessDB, now = Date.now()): Promise<void> {
  await db.transaction('rw', [db.settings, db.categories, db.equipment, db.exercises], async () => {
    const settings = (await db.settings.get('settings')) ?? { ...DEFAULT_SETTINGS };
    if (settings.seedVersion >= SEED_VERSION) return;

    // Categories: add missing ones.
    for (const [i, c] of CATEGORY_SEEDS.entries()) {
      const existing = await db.categories.where('key').equals(c.key).first();
      if (!existing) {
        await db.categories.add({ id: `cat_${c.key.replace('.', '_')}`, ...c, sortOrder: i, createdAt: now, updatedAt: now });
      }
    }

    // Equipment: add missing ones, keep user edits (label, availability, deletions).
    for (const [i, eq] of EQUIPMENT_SEEDS.entries()) {
      const existing = await db.equipment.where('key').equals(eq.key).first();
      if (!existing) {
        await db.equipment.add({
          id: `eq_${eq.key}`,
          ...eq,
          available: true,
          isCustom: false,
          sortOrder: i,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    // Exercises: upsert built-ins, preserving per-user fields.
    const existing = new Map((await db.exercises.bulkGet(EXERCISE_SEEDS.map((s) => s.id))).filter(Boolean).map((x) => [x!.id, x!]));
    const rows: Exercise[] = EXERCISE_SEEDS.map((s) => {
      const prev = existing.get(s.id);
      return {
        ...s,
        isFavorite: prev?.isFavorite ?? false,
        lastUsedAt: prev?.lastUsedAt,
        deletedAt: prev?.deletedAt,
        // Muscles you corrected yourself stay as you set them.
        ...(prev?.musclesEdited && { musclesEdited: true, primaryMuscles: prev.primaryMuscles, secondaryMuscles: prev.secondaryMuscles }),
        createdAt: prev?.createdAt ?? now,
        updatedAt: now,
      };
    });
    await db.exercises.bulkPut(rows);

    await db.settings.put({ ...DEFAULT_SETTINGS, ...settings, seedVersion: SEED_VERSION });
  });
}
