import Dexie, { type EntityTable } from 'dexie';
import type { Category, Circuit, Equipment, Exercise, Folder, Journey, MediaAsset, Settings, WorkoutSession } from '../domain/types';

export class FitnessDB extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  categories!: EntityTable<Category, 'id'>;
  equipment!: EntityTable<Equipment, 'id'>;
  circuits!: EntityTable<Circuit, 'id'>;
  folders!: EntityTable<Folder, 'id'>;
  sessions!: EntityTable<WorkoutSession, 'id'>;
  media!: EntityTable<MediaAsset, 'id'>;
  settings!: EntityTable<Settings, 'id'>;
  journeys!: EntityTable<Journey, 'id'>;

  constructor(name = 'my-fitness-app') {
    super(name);
    this.version(1).stores({
      exercises: 'id, name, *categoryKeys, *equipmentKeys, difficulty, isFavorite, lastUsedAt, isCustom',
      categories: 'id, &key, group',
      equipment: 'id, &key, available',
      circuits: 'id, name, folderId, isFavorite, *tags, updatedAt',
      folders: 'id, sortOrder',
      sessions: 'id, circuitId, startedAt',
      media: 'id',
      settings: 'id',
    });
    // v2 (journeys): adds a table and an index only, so existing data is untouched.
    this.version(2).stores({
      sessions: 'id, circuitId, startedAt, journeyId',
      journeys: 'id, status, *workoutIds, updatedAt',
    });
  }
}

export const db = new FitnessDB();
