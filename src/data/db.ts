import Dexie, { type EntityTable } from 'dexie';
import type { Category, Circuit, Equipment, Exercise, ExplainerEdit, ExplainerSuggestion, Folder, Journey, MediaAsset, ScheduledWorkout, Settings, WorkoutSession } from '../domain/types';
import { fromLegacy } from '../domain/explainer/explainer';
import type { ExerciseMediaLink } from '../domain/media/exerciseMedia';
import type { Assessment, JourneyDefinition } from '../domain/journey/engine/types';
import type { Commitment, SavedWeek } from '../domain/planner/types';
import type { Activity, Quest, QuestDef } from '../domain/quests/types';
import { dbName } from './sync/account';

/** What this browser and the account last agreed on for one record (data/sync/engine.ts). */
export interface SyncRow {
  /** store|id */
  key: string;
  store: string;
  id: string;
  /** The record as text; null = deleted. */
  base: string | null;
  /** The server's number for it. */
  rev: number;
  /** 1 = in the account, but not here yet. */
  waiting?: 1;
}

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
  explainerEdits!: EntityTable<ExplainerEdit, 'id'>;
  explainerSuggestions!: EntityTable<ExplainerSuggestion, 'id'>;
  schedule!: EntityTable<ScheduledWorkout, 'id'>;
  exerciseMedia!: EntityTable<ExerciseMediaLink, 'id'>;
  journeyDefs!: EntityTable<JourneyDefinition, 'id'>;
  assessments!: EntityTable<Assessment, 'id'>;
  questDefs!: EntityTable<QuestDef, 'id'>;
  quests!: EntityTable<Quest, 'id'>;
  activities!: EntityTable<Activity, 'id'>;
  commitments!: EntityTable<Commitment, 'id'>;
  savedWeeks!: EntityTable<SavedWeek, 'id'>;
  syncState!: EntityTable<SyncRow, 'key'>;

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
    // v3 (explainers): two new tables; your own exercises get an explainer built from
    // their steps, cues and mistakes. Built-ins read theirs from the seed, so they are untouched.
    this.version(3)
      .stores({
        explainerEdits: 'id',
        explainerSuggestions: 'id, exerciseId, status, updatedAt',
      })
      .upgrade(async (tx) => {
        await tx.table<Exercise, string>('exercises').toCollection().modify((ex) => {
          if (ex.isCustom && !ex.explainer) ex.explainer = { ...fromLegacy(ex, {}, 'me'), updatedAt: ex.updatedAt };
        });
      });
    // v4 (training calendar): one new table, nothing else changes.
    this.version(4).stores({
      schedule: 'id, date, workoutId, journeyId, seriesId, status, completedSessionId, updatedAt',
    });
    // v5 (exercise media library): links exercises to uploaded illustrations / demo videos by exercise id.
    // One new table; exercise records, workouts and history are untouched.
    this.version(5).stores({
      exerciseMedia: 'id, updatedAt',
    });
    // v6 (guided journeys): shared definitions made or changed here, and test results. Two new tables;
    // existing journeys, workouts and history are untouched.
    this.version(6).stores({
      journeyDefs: 'id, updatedAt',
      assessments: 'id, journeyId, testId, at',
    });
    // v7 (challenges and quests): your own definitions, the ones you take part in, and activity added by hand.
    // Three new tables; workouts, history and journeys are untouched.
    this.version(7).stores({
      questDefs: 'id, updatedAt',
      quests: 'id, defId, updatedAt',
      activities: 'id, date',
    });
    // v8 (your data in your account): what was last agreed with the server. One new table, nothing else changes.
    this.version(8).stores({
      syncState: 'key, store, waiting',
    });
    // v9 (planner): training elsewhere, games and busy time, and saved weeks. Two new tables; planned workouts stay in
    // `schedule` and only get optional fields, so an older version of the app still reads them.
    this.version(9).stores({
      commitments: 'id, updatedAt',
      savedWeeks: 'id, updatedAt',
    }).upgrade(async (tx) => {
      // The version before this one passed over the two new kinds when it fetched from the account. Asking for everything
      // once more brings them; what is the same here already stays as it is.
      await tx.table<SyncRow, string>('syncState').where('key').equals('#cursor').modify({ rev: 0 });
    });
  }
}

export const db = new FitnessDB(dbName());
