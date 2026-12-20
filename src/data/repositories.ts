import { currentExplainer } from './explainers';
import { ulid } from 'ulid';
import { db } from './db';
import type { AssetLicense, Category, CategoryGroup, Circuit, Equipment, Exercise, Folder, Settings, WorkoutSession } from '../domain/types';
import { categoryKey } from '../domain/categories';
import { duplicateExercise, newMediaAsset, uploadedAssetId, withUpload, withoutUploads } from '../domain/exercise/custom';
import { duplicateCircuit } from '../domain/circuit/factory';
import { slugify } from './seed/exercises/build';
import type { Journey, JourneyStatus } from '../domain/types';
import { createJourney, duplicateJourney, addDays, daysBetween, type JourneyTemplate } from '../domain/journey/journey';
import { TEMPLATES, circuitFromTemplate } from '../domain/templates/templates';
import { PROGRAMMES, programmeOf } from '../domain/journey/programmes';
import { perWeekByCircuit } from '../domain/journey/programme';
import type { AssessmentRound } from '../domain/types';
import { dayKey } from '../domain/history/stats';
import { scheduleRepo } from './scheduleRepo';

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
  /** Saves a finished workout and marks its calendar entry done (scheduleId = started from the calendar). */
  async save(s: WorkoutSession, scheduleId?: string) {
    await db.transaction('rw', db.sessions, db.exercises, async () => {
      await db.sessions.put(s);
      const used = [...new Set(s.sets.filter((x) => x.status === 'completed').map((x) => x.exerciseId))];
      for (const id of used) await db.exercises.update(id, { lastUsedAt: s.endedAt });
    });
    await scheduleRepo.linkSession(s, scheduleId);
  },
  async update(id: string, patch: Partial<Pick<WorkoutSession, 'rpe' | 'notes'>>) {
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
  /** Soft delete. Workouts and session history stay. */
  async remove(id: string) { await touch(id, { deletedAt: Date.now() }); },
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
  async removeWorkout(id: string, circuitId: string) {
    const j = await db.journeys.get(id);
    if (!j) return;
    const perWeek = { ...j.perWeek };
    delete perWeek[circuitId];
    await touch(id, { workoutIds: j.workoutIds.filter((c) => c !== circuitId), perWeek });
  },
  async reorder(id: string, workoutIds: string[]) { await touch(id, { workoutIds }); },
  /**
   * Programme journeys (D104): rewrites the journey's slot workouts with a level's version (same circuit ids,
   * folders and history) and sets the weekly counts for that level.
   */
  async applyLevel(id: string, level: number, now = Date.now()) {
    return db.transaction('rw', [db.journeys, db.circuits, db.exercises], async () => {
      const j = await db.journeys.get(id);
      const p = programmeOf(j);
      if (!j || !p) return;
      const exercises = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
      const circuits = (await db.circuits.bulkGet(j.workoutIds)).filter((c): c is Circuit => !!c && !c.deletedAt);
      for (const c of circuits) {
        if (!c.templateKey || !p.slots.some((s) => s.templateKey === c.templateKey)) continue;
        const fresh = circuitFromTemplate(p.workout(c.templateKey, level), (x) => exercises.get(x), now);
        await db.circuits.put({ ...c, blocks: fresh.blocks, restBetweenBlocksSec: fresh.restBetweenBlocksSec, getReadySec: fresh.getReadySec, updatedAt: now });
      }
      await touch(id, { level, perWeek: { ...j.perWeek, ...perWeekByCircuit(p, level, circuits) } });
    });
  },
  /** Saves one round of programme tests (replaces the round of that week). */
  async saveAssessment(id: string, round: AssessmentRound) {
    const j = await db.journeys.get(id);
    if (!j) return;
    const others = (j.assessments ?? []).filter((r) => r.week !== round.week);
    const assessments = Object.keys(round.results).length ? [...others, round] : others;
    await touch(id, { assessments: assessments.sort((a, b) => a.week - b.week) });
  },
  async setPerWeek(id: string, circuitId: string, n: number) {
    const j = await db.journeys.get(id);
    if (j) await touch(id, { perWeek: { ...j.perWeek, [circuitId]: Math.max(0, Math.min(7, n)) } });
  },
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
      // A programme journey gets its own copies of its workouts, since levelling up rewrites them.
      const own = !!(tpl.programmeKey && PROGRAMMES[tpl.programmeKey]);
      for (const [i, w] of tpl.workouts.entries()) {
        let c = own ? undefined : circuits.find((x) => x.templateKey === w.templateKey);
        if (!c) {
          const def = TEMPLATES.find((d) => d.key === w.templateKey);
          if (!def) continue;
          c = circuitFromTemplate(def, (id) => exercises.get(id), now + i);
          if (own) c.folderId = circuits.find((x) => x.templateKey === w.templateKey)?.folderId;
          await db.circuits.add(c);
          circuits.push(c);
        }
        ids.push(c.id);
        perWeek[c.id] = w.perWeek;
      }
      const start = dayKey(now);
      const j = createJourney({ name: tpl.name, objective: tpl.objective, goal: tpl.goal, color: tpl.color, icon: tpl.icon, target: tpl.target,
        startDate: start, endDate: addDays(start, tpl.weeks * 7 - 1), workoutIds: ids, perWeek, templateKey: tpl.key,
        ...(own ? { programmeKey: tpl.programmeKey, level: 1 } : {}) }, now);
      await db.journeys.add(j);
      return j;
    });
  },
};
