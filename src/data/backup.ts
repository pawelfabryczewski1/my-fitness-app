import { db } from './db';
import { ensureSeeded } from './seed/seedDb';
import { blobToDataUrl, dataUrlToBlob } from '../domain/exercise/libraryFile';
import type { ExerciseMediaLink } from '../domain/media/exerciseMedia';
import type { Assessment, JourneyDefinition } from '../domain/journey/engine/types';
import type { Circuit, Equipment, Exercise, ExplainerEdit, ExplainerSuggestion, Folder, Journey, MediaAsset, ScheduledWorkout, Settings, WorkoutSession } from '../domain/types';
import type { Activity, Quest, QuestDef } from '../domain/quests/types';
import type { Commitment, SavedWeek } from '../domain/planner/types';

/** Everything on the phone in one file. Versioned so later builds can read old backups. */
export interface BackupFile {
  app: 'my-fitness-app';
  kind: 'backup';
  version: 1;
  exportedAt: string;
  exercises: Exercise[];
  equipment: Equipment[];
  circuits: Circuit[];
  folders: Folder[];
  sessions: WorkoutSession[];
  settings: Settings[];
  media: (Omit<MediaAsset, 'blob'> & { dataUrl: string })[];
  /** Added with journeys; older backups have none. */
  journeys?: Journey[];
  /** Added with explainers; older backups have none. */
  explainerEdits?: ExplainerEdit[];
  explainerSuggestions?: ExplainerSuggestion[];
  /** Added with the training calendar; older backups have none. */
  schedule?: ScheduledWorkout[];
  /** Added with the exercise media library; older backups have none. */
  exerciseMedia?: ExerciseMediaLink[];
  /** Added with guided journeys; older backups have none. */
  journeyDefs?: JourneyDefinition[];
  assessments?: Assessment[];
  /** Added with challenges and quests; older backups have none. */
  questDefs?: QuestDef[];
  quests?: Quest[];
  activities?: Activity[];
  /** Added with the planner; older backups have none. */
  commitments?: Commitment[];
  savedWeeks?: SavedWeek[];
}

export function isBackupFile(x: unknown): x is BackupFile {
  const f = x as BackupFile;
  return !!f && f.app === 'my-fitness-app' && f.kind === 'backup' && f.version === 1
    && ['exercises', 'equipment', 'circuits', 'folders', 'sessions', 'settings', 'media'].every((k) => Array.isArray((f as unknown as Record<string, unknown>)[k]));
}

export async function createBackup(): Promise<BackupFile> {
  const media = await db.media.toArray();
  return {
    app: 'my-fitness-app',
    kind: 'backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    exercises: await db.exercises.toArray(),
    equipment: await db.equipment.toArray(),
    circuits: await db.circuits.toArray(),
    folders: await db.folders.toArray(),
    sessions: await db.sessions.toArray(),
    settings: await db.settings.toArray(),
    journeys: await db.journeys.toArray(),
    explainerEdits: await db.explainerEdits.toArray(),
    explainerSuggestions: await db.explainerSuggestions.toArray(),
    schedule: await db.schedule.toArray(),
    exerciseMedia: await db.exerciseMedia.toArray(),
    journeyDefs: await db.journeyDefs.toArray(),
    assessments: await db.assessments.toArray(),
    questDefs: await db.questDefs.toArray(),
    quests: await db.quests.toArray(),
    activities: await db.activities.toArray(),
    commitments: await db.commitments.toArray(),
    savedWeeks: await db.savedWeeks.toArray(),
    media: await Promise.all(media.map(async ({ blob, ...rest }) => ({ ...rest, dataUrl: await blobToDataUrl(blob) }))),
  };
}

/** Replaces everything on this phone with the backup, then tops up built-in data. */
export async function restoreBackup(data: unknown): Promise<{ circuits: number; sessions: number }> {
  if (!isBackupFile(data)) throw new Error('not a backup file');
  const media: MediaAsset[] = data.media.map(({ dataUrl, ...rest }) => ({ ...rest, blob: dataUrlToBlob(dataUrl) }));
  await db.transaction('rw', [db.exercises, db.equipment, db.circuits, db.folders, db.sessions, db.settings, db.media, db.journeys, db.explainerEdits, db.explainerSuggestions, db.schedule, db.exerciseMedia, db.journeyDefs, db.assessments, db.questDefs, db.quests, db.activities, db.commitments, db.savedWeeks], async () => {
    await Promise.all([db.exercises.clear(), db.equipment.clear(), db.circuits.clear(), db.folders.clear(), db.sessions.clear(), db.settings.clear(), db.media.clear(), db.journeys.clear(), db.explainerEdits.clear(), db.explainerSuggestions.clear(), db.schedule.clear(), db.exerciseMedia.clear(), db.journeyDefs.clear(), db.assessments.clear(), db.questDefs.clear(), db.quests.clear(), db.activities.clear(), db.commitments.clear(), db.savedWeeks.clear()]);
    await db.commitments.bulkPut(data.commitments ?? []);
    await db.savedWeeks.bulkPut(data.savedWeeks ?? []);
    await db.journeyDefs.bulkPut(data.journeyDefs ?? []);
    await db.assessments.bulkPut(data.assessments ?? []);
    await db.questDefs.bulkPut(data.questDefs ?? []);
    await db.quests.bulkPut(data.quests ?? []);
    await db.activities.bulkPut(data.activities ?? []);
    await db.exerciseMedia.bulkPut(data.exerciseMedia ?? []);
    await db.schedule.bulkPut(data.schedule ?? []);
    await db.explainerEdits.bulkPut(data.explainerEdits ?? []);
    await db.explainerSuggestions.bulkPut(data.explainerSuggestions ?? []);
    await db.journeys.bulkPut(data.journeys ?? []);
    await db.exercises.bulkPut(data.exercises);
    await db.equipment.bulkPut(data.equipment);
    await db.circuits.bulkPut(data.circuits);
    await db.folders.bulkPut(data.folders);
    await db.sessions.bulkPut(data.sessions);
    await db.settings.bulkPut(data.settings);
    await db.media.bulkPut(media);
  });
  await ensureSeeded(db);
  return { circuits: data.circuits.filter((c) => !c.deletedAt).length, sessions: data.sessions.filter((s) => !s.deletedAt).length };
}
