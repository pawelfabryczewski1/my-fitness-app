import { currentExplainer } from './explainers';
import { ulid } from 'ulid';
import { db } from './db';
import type { AssetLicense, Category, CategoryGroup, Circuit, Equipment, Exercise, Folder, MuscleKey, ScheduledWorkout, Settings, WorkoutSession } from '../domain/types';
import { categoryKey } from '../domain/categories';
import { duplicateExercise, newMediaAsset, uploadedAssetId, withUpload, withoutUploads } from '../domain/exercise/custom';
import { duplicateCircuit } from '../domain/circuit/factory';
import { slugify } from './seed/exercises/build';
import type { Journey, JourneyMilestone, JourneyStatus } from '../domain/types';
import { createJourney, duplicateJourney, addDays, daysBetween, type JourneyTemplate } from '../domain/journey/journey';
import { TEMPLATES, circuitFromTemplate } from '../domain/templates/templates';
import { dayKey, isCompleted } from '../domain/history/stats';
import { scheduleRepo } from './scheduleRepo';
import { guidedRepo } from './guidedRepo';

export const exercisesRepo = {
  async toggleFavorite(id: string) {
    const ex = await db.exercises.get(id);
    if (ex) await db.exercises.update(id, { isFavorite: !ex.isFavorite, updatedAt: Date.now() });
  },
  /** Save a custom exercise. Built-ins are never overwritten: duplicate them first. */
  async saveCustom(ex: Exercise) {
    if (!ex.isCustom) throw new Error('Only custom exercises can be edited');
    await db.exercises.put({ ...ex, name: ex.name.trim(), updatedAt: Date.now() });
  },
  /** Changes which muscles an exercise trains, also of built-in ones; library updates then keep your choice. */
  async setMuscles(id: string, primaryMuscles: MuscleKey[], secondaryMuscles: MuscleKey[]) {
    const ex = await db.exercises.get(id);
    if (ex && primaryMuscles.length) await db.exercises.update(id, { primaryMuscles, secondaryMuscles: secondaryMuscles.filter((m) => !primaryMuscles.includes(m)), musclesEdited: ex.isCustom ? undefined : true, updatedAt: Date.now() });
  },
  /** Back to the muscles the exercise came with. */
  async resetMuscles(id: string) {
    const { EXERCISE_SEEDS } = await import('./seed/exercises');
    const seed = EXERCISE_SEEDS.find((e) => e.id === id);
    if (seed) await db.exercises.update(id, { primaryMuscles: seed.primaryMuscles, secondaryMuscles: seed.secondaryMuscles, musclesEdited: undefined, updatedAt: Date.now() });
  },
  async duplicate(id: string): Promise<Exercise | undefined> {
    const ex = await db.exercises.get(id);
    if (!ex) return;
    // Your copy keeps the whole explainer (summary, fixes, videos), now yours to edit.
    const explainer = { ...(await currentExplainer(ex)), updatedAt: Date.now(), updatedBy: 'me' };
    const copy = { ...duplicateExercise(ex), explainer };
    await db.exercises.add(copy);
    return copy;
  },
  /** Soft delete a custom exercise and its uploaded media. Circuits that use it show it as missing. */
  async remove(id: string) {
    const ex = await db.exercises.get(id);
    if (!ex?.isCustom) return;
    const now = Date.now();
    await db.transaction('rw', [db.exercises, db.media], async () => {
      await db.exercises.update(id, { deletedAt: now, updatedAt: now });
      const assetId = uploadedAssetId(ex);
      if (assetId) await db.media.delete(assetId);
    });
  },
  /** Store an upload on the phone and make it the exercise's first media source. */
  async attachMedia(ex: Exercise, blob: Blob, license: AssetLicense): Promise<Exercise> {
    const asset = newMediaAsset(blob, license);
    const old = uploadedAssetId(ex);
    const next = withUpload(ex, asset);
    await db.transaction('rw', [db.media], async () => {
      await db.media.add(asset);
      if (old) await db.media.delete(old);
    });
    return next;
  },
  async detachMedia(ex: Exercise): Promise<Exercise> {
    const old = uploadedAssetId(ex);
    if (old) await db.media.delete(old);
    return withoutUploads(ex);
  },
};

export const equipmentRepo = {
  async setAvailable(id: string, available: boolean) {
    await db.equipment.update(id, { available, updatedAt: Date.now() });
    await settingsRepo.update({ equipmentAsked: true });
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

// ---------- body regions, types, muscles ----------

export const categoriesRepo = {
  async add(group: CategoryGroup, label: string): Promise<Category | undefined> {
    const clean = label.trim();
    if (!clean) return;
    const base = slugify(clean).replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase()) || 'custom';
    let key = categoryKey(group, base);
    while (await db.categories.where('key').equals(key).first()) key = categoryKey(group, `${base}_${Math.floor(Math.random() * 1000)}`);
    const now = Date.now();
    const item: Category = { id: `cat_${ulid()}`, group, key, label: clean, sortOrder: await db.categories.count(), isCustom: true, createdAt: now, updatedAt: now };
    await db.categories.add(item);
    return item;
  },
  async rename(id: string, label: string) {
    const clean = label.trim();
    if (clean) await db.categories.update(id, { label: clean, updatedAt: Date.now() });
  },
  /** Only ones you added can be removed; exercises keep the key but it no longer shows. */
  async remove(id: string) {
    const c = await db.categories.get(id);
    if (c?.isCustom) await db.categories.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
  },
};

// ---------- circuits ----------

const UNSAVED = 'unsaved-workout';

export const circuitsRepo = {
  async save(c: Circuit) {
    await db.circuits.put({ ...c, updatedAt: Date.now() });
  },
  /** Save while the app is closing. The database may be cut off halfway, so a copy waits until it is really in. */
  async saveOnLeave(c: Circuit) {
    try { localStorage.setItem(UNSAVED, JSON.stringify({ ...c, updatedAt: Date.now() })); } catch { /* storage full: the normal save still runs */ }
    await circuitsRepo.save(c);
    localStorage.removeItem(UNSAVED);
  },
  /** At start: the last change of a workout that didn't make it into the database. */
  async recoverUnsaved() {
    const raw = localStorage.getItem(UNSAVED);
    if (!raw) return;
    localStorage.removeItem(UNSAVED);
    try {
      const c = JSON.parse(raw) as Circuit;
      const has = await db.circuits.get(c.id);
      if (has && !has.deletedAt && has.updatedAt < c.updatedAt) await db.circuits.put(c);
    } catch { /* not readable: nothing to bring back */ }
  },
  async duplicate(id: string): Promise<Circuit | undefined> {
    const c = await db.circuits.get(id);
    if (!c) return;
    const copy = duplicateCircuit(c);
    await db.circuits.add(copy);
    return copy;
  },
  /** Soft delete. What is still planned with it leaves the calendar too; history stays. */
  async remove(id: string, now = Date.now()) {
    await db.transaction('rw', db.circuits, db.schedule, async () => {
      await db.circuits.update(id, { deletedAt: now, updatedAt: now });
      await scheduleRepo.removeOpen((e) => e.workoutId === id, now);
    });
  },
  /** Takes a delete back, with its calendar entries. */
  async restore(id: string) {
    await db.transaction('rw', db.circuits, db.schedule, async () => {
      const at = (await db.circuits.get(id))?.deletedAt;
      await db.circuits.update(id, { deletedAt: undefined, updatedAt: Date.now() });
      if (at) await scheduleRepo.restoreOpen((e) => e.workoutId === id, at);
    });
  },
  async toggleFavorite(id: string) {
    const c = await db.circuits.get(id);
    if (c) await db.circuits.update(id, { isFavorite: !c.isFavorite });
  },
};

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const folderNamed = async (name: string) => (await db.folders.toArray()).find((f) => !f.deletedAt && sameName(f.name, name));

export const foldersRepo = {
  /** A name you already have gives that folder back, so there are never two that look the same. */
  async add(name: string): Promise<Folder | undefined> {
    const clean = name.trim();
    if (!clean) return;
    const has = await folderNamed(clean);
    if (has) return has;
    const now = Date.now();
    const f: Folder = { id: ulid(), name: clean, sortOrder: await db.folders.count(), createdAt: now, updatedAt: now };
    await db.folders.add(f);
    return f;
  },
  /** False when another folder already has that name. */
  async rename(id: string, name: string): Promise<boolean> {
    if (!name.trim()) return false;
    const has = await folderNamed(name);
    if (has && has.id !== id) return false;
    await db.folders.update(id, { name: name.trim(), updatedAt: Date.now() });
    return true;
  },
  /** Removes the folder; its circuits move back to "All". */
  async remove(id: string) {
    await db.transaction('rw', db.folders, db.circuits, async () => {
      await db.folders.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
      await db.circuits.where('folderId').equals(id).modify((c) => { delete c.folderId; c.updatedAt = Date.now(); });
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
  /** Saves a finished workout once (a second save of the same one changes nothing) and marks its calendar entry done (scheduleId = started from the calendar). */
  async save(s: WorkoutSession, scheduleId?: string) {
    await db.transaction('rw', db.sessions, db.exercises, async () => {
      if (await db.sessions.get(s.id)) return;
      await db.sessions.add(s);
      const used = [...new Set(s.sets.filter((x) => x.status === 'completed').map((x) => x.exerciseId))];
      for (const id of used) await db.exercises.update(id, { lastUsedAt: s.endedAt });
    });
    await scheduleRepo.linkSession(s, scheduleId);
    // A calendar entry can have given it a journey just now.
    const journeyId = (await db.sessions.get(s.id))?.journeyId;
    if (journeyId) await guidedRepo.advance(journeyId);
  },
  /**
   * Saves a workout the moment it is finished, and starts a journey that was waiting for its first one.
   * `takeBack` deletes it again and puts the journey back as it was, for a workout finished by accident.
   */
  async finish(s: WorkoutSession, scheduleId?: string): Promise<{ takeBack: () => Promise<void> }> {
    const before = s.journeyId ? await db.journeys.get(s.journeyId) : undefined;
    if (before && isCompleted(s) && before.status === 'paused') await journeysRepo.setStatus(before.id, 'active');
    await sessionsRepo.save(s, scheduleId);
    return {
      takeBack: async () => {
        await sessionsRepo.remove(s.id);
        if (before) await touch(before.id, { status: before.status, startDate: before.startDate, endDate: before.endDate, opened: before.opened, completedAt: before.completedAt });
      },
    };
  },
  /** Undo of a delete, with everything saving does. */
  async restore(id: string, scheduleId?: string) {
    await db.sessions.update(id, { deletedAt: undefined, updatedAt: Date.now() });
    const s = await db.sessions.get(id);
    if (!s) return;
    if (s.journeyId && isCompleted(s) && (await db.journeys.get(s.journeyId))?.status === 'paused') await journeysRepo.setStatus(s.journeyId, 'active');
    await scheduleRepo.linkSession(s, scheduleId);
    if (s.journeyId) await guidedRepo.advance(s.journeyId);
  },
  /** Your own words about a workout, or a correction of what was done. */
  async update(id: string, patch: Partial<Pick<WorkoutSession, 'rpe' | 'notes' | 'sets' | 'counts' | 'activeDurationMs'>>) {
    await db.sessions.update(id, { ...patch, updatedAt: Date.now() });
  },
  async remove(id: string) {
    await db.sessions.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
    await scheduleRepo.unlinkSession(id);
  },
};

// ---------- journeys ----------

const touch = async (id: string, patch: Partial<Journey>) => { await db.journeys.update(id, { ...patch, updatedAt: Date.now() }); };

export const journeysRepo = {
  async save(j: Journey) {
    await db.journeys.put({ ...j, updatedAt: Date.now() });
  },
  async duplicate(id: string): Promise<Journey | undefined> {
    const j = await db.journeys.get(id);
    if (!j) return;
    const copy = duplicateJourney(j);
    await db.journeys.add(copy);
    return copy;
  },
  /** Soft delete. Workouts and session history stay; what was still planned for it leaves the calendar. */
  async remove(id: string, now = Date.now()) {
    await db.transaction('rw', db.journeys, db.schedule, async () => {
      await touch(id, { deletedAt: now });
      await scheduleRepo.removeOpen((e) => e.journeyId === id, now);
    });
  },
  /** Takes a delete back, with its calendar entries. */
  async restore(id: string) {
    await db.transaction('rw', db.journeys, db.schedule, async () => {
      const at = (await db.journeys.get(id))?.deletedAt;
      await touch(id, { deletedAt: undefined });
      if (at) await scheduleRepo.restoreOpen((e) => e.journeyId === id, at);
    });
  },
  /** Resuming a journey with no sessions yet restarts its dates from today, keeping its length. */
  async setStatus(id: string, status: JourneyStatus, now = Date.now()) {
    const j = await db.journeys.get(id);
    if (!j) return;
    const untouched = status === 'active' && j.status === 'paused' && (await db.sessions.where('journeyId').equals(id).count()) === 0;
    if (!untouched) return touch(id, { status });
    const start = dayKey(now);
    const len = j.endDate ? daysBetween(j.startDate, j.endDate) : undefined;
    await touch(id, { status, startDate: start, endDate: len !== undefined ? addDays(start, len) : undefined });
  },
  async addWorkouts(id: string, circuitIds: string[]) {
    const j = await db.journeys.get(id);
    if (!j) return;
    await touch(id, { workoutIds: [...j.workoutIds, ...circuitIds.filter((c) => !j.workoutIds.includes(c))] });
  },
  /** Also takes this journey's open entries of the workout off the calendar. Returns how to take it back. */
  async removeWorkout(id: string, circuitId: string, now = Date.now()): Promise<(() => Promise<void>) | undefined> {
    const j = await db.journeys.get(id);
    if (!j) return;
    const perWeek = { ...j.perWeek };
    delete perWeek[circuitId];
    await touch(id, { workoutIds: j.workoutIds.filter((c) => c !== circuitId), perWeek, optionalIds: j.optionalIds?.filter((c) => c !== circuitId), skips: j.skips?.filter((x) => x.workoutId !== circuitId) });
    const mine = (e: ScheduledWorkout) => e.journeyId === id && e.workoutId === circuitId;
    await scheduleRepo.removeOpen(mine, now);
    return async () => { await journeysRepo.save(j); await scheduleRepo.restoreOpen(mine, now); };
  },
  async reorder(id: string, workoutIds: string[]) { await touch(id, { workoutIds }); },
  async setPerWeek(id: string, circuitId: string, n: number) {
    const j = await db.journeys.get(id);
    if (j) await touch(id, { perWeek: { ...j.perWeek, [circuitId]: Math.max(0, Math.min(7, n)) } });
  },
  /** Optional workouts keep their sessions but no longer count towards the plan. */
  async setOptional(id: string, circuitId: string, on: boolean) {
    const j = await db.journeys.get(id);
    if (!j) return;
    const rest = (j.optionalIds ?? []).filter((c) => c !== circuitId);
    // Planned 0 times a week is optional too, so making it count again needs at least one.
    const perWeek = !on && j.perWeek?.[circuitId] === 0 ? { ...j.perWeek, [circuitId]: 1 } : j.perWeek;
    await touch(id, { optionalIds: on ? [...rest, circuitId] : rest, perWeek });
  },
  /** Leaves out one session of a workout, also on today's calendar. */
  async skipOnce(id: string, circuitId: string, now = Date.now()) {
    const j = await db.journeys.get(id);
    if (!j) return;
    await touch(id, { skips: [...(j.skips ?? []), { workoutId: circuitId, at: now }] });
    const today = dayKey(now);
    const entry = (await db.schedule.where('journeyId').equals(id).toArray()).find((e) => !e.deletedAt && e.workoutId === circuitId && e.date === today && e.status === 'planned');
    if (entry) await scheduleRepo.setStatus(entry.id, 'skipped');
  },
  async undoSkip(id: string, circuitId: string) {
    const j = await db.journeys.get(id);
    const last = j?.skips?.filter((x) => x.workoutId === circuitId).at(-1);
    if (!j || !last) return;
    await touch(id, { skips: j.skips!.filter((x) => x !== last) });
    const entry = (await db.schedule.where('journeyId').equals(id).toArray()).find((e) => !e.deletedAt && e.workoutId === circuitId && e.date === dayKey(last.at) && e.status === 'skipped');
    if (entry) await scheduleRepo.setStatus(entry.id, 'planned');
  },
  async setMilestones(id: string, milestones: JourneyMilestone[]) { await touch(id, { milestones }); },
  /** For "Add to journey" on a workout card. */
  async toggleWorkout(id: string, circuitId: string) {
    const j = await db.journeys.get(id);
    if (!j) return;
    if (j.workoutIds.includes(circuitId)) await journeysRepo.removeWorkout(id, circuitId);
    else await journeysRepo.addWorkouts(id, [circuitId]);
  },
  /** Creates a journey from a starter template; reuses your ready-made workouts, or adds them if missing. */
  async fromTemplate(tpl: JourneyTemplate, now = Date.now()): Promise<Journey> {
    return db.transaction('rw', [db.journeys, db.circuits, db.exercises], async () => {
      const circuits = (await db.circuits.toArray()).filter((c) => !c.deletedAt && !c.isDraft);
      const exercises = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
      const ids: string[] = [];
      const perWeek: Record<string, number> = {};
      for (const [i, w] of tpl.workouts.entries()) {
        let c = circuits.find((x) => x.templateKey === w.templateKey);
        if (!c) {
          const def = TEMPLATES.find((d) => d.key === w.templateKey);
          if (!def) continue;
          c = circuitFromTemplate(def, (id) => exercises.get(id), now + i);
          await db.circuits.add(c);
          circuits.push(c);
        }
        ids.push(c.id);
        perWeek[c.id] = w.perWeek;
      }
      const start = dayKey(now);
      const j = createJourney({ name: tpl.name, objective: tpl.objective, goal: tpl.goal, color: tpl.color, icon: tpl.icon, target: tpl.target,
        startDate: start, endDate: addDays(start, tpl.weeks * 7 - 1), workoutIds: ids, perWeek, templateKey: tpl.key }, now);
      await db.journeys.add(j);
      return j;
    });
  },
};
