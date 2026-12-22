// Guided journeys on this phone: shared definitions, your own progress records, and joining the two.
// Rules live in domain/journey/engine; this file only reads, writes and calls it.
import { ulid } from 'ulid';
import { db } from './db';
import type { Circuit, Exercise, Folder, ID, Journey } from '../domain/types';
import { addDays, createJourney } from '../domain/journey/journey';
import { exerciseHistories } from '../domain/history/records';
import { dayKey } from '../domain/history/stats';
import { SHIPPED_JOURNEYS } from '../domain/journey/engine/definitions';
import { changes, evaluate, isGuided, openedIds, route, type EngineEvent, type GuidedJourney } from '../domain/journey/engine/engine';
import type { Adjustment, Assessment, ChallengeDef, Change, JourneyDefinition, Publication, ResultSource, RunContext, TestDef, WorkoutRef } from '../domain/journey/engine/types';
import { GUIDED_TEMPLATES } from '../domain/templates/guided';
import { TEMPLATES, circuitFromTemplate } from '../domain/templates/templates';

const ALL_TEMPLATES = [...TEMPLATES, ...GUIDED_TEMPLATES];
/** Older results say too little about today. */
const KNOWN_DAYS = 60;
export interface KnownResult { value: number; at: number; source: ResultSource; from: 'journey' | 'workout' }

const templateOf = (ref: WorkoutRef) => (ref.startsWith('tpl:') ? ALL_TEMPLATES.find((x) => x.key === ref.slice(4)) : undefined);

/** Shipped journeys, with your changes in place of the original, then the ones made here. */
export async function definitions(): Promise<JourneyDefinition[]> {
  const own = (await db.journeyDefs.toArray()).filter((d) => !d.deletedAt);
  const byId = new Map(own.map((d) => [d.id, d]));
  return [...SHIPPED_JOURNEYS.map((d) => byId.get(d.id) ?? d), ...own.filter((d) => !isShipped(d.id)).sort((a, b) => a.createdAt - b.createdAt)];
}
export const isShipped = (id: ID) => SHIPPED_JOURNEYS.some((d) => d.id === id);

export const refsOf = (challenges: ChallengeDef[]) => [...new Set(challenges.flatMap((c) => c.steps.flatMap((s) => [s.workout, ...(s.alternatives ?? [])])))];

/** The workout on this phone behind each reference. The oldest wins when a ready-made one was copied. */
export function resolveRefs(refs: WorkoutRef[], circuits: Circuit[]): Map<WorkoutRef, ID> {
  const live = circuits.filter((c) => !c.deletedAt && !c.isDraft).sort((a, b) => a.createdAt - b.createdAt);
  return new Map(refs.flatMap((ref) => {
    const c = ref.startsWith('tpl:') ? live.find((x) => x.templateKey === ref.slice(4)) : live.find((x) => x.id === ref);
    return c ? [[ref, c.id] as const] : [];
  }));
}
/** What a workout is called before it was added to this phone. */
export const refName = (ref: WorkoutRef, circuits: Map<ID, Circuit>, resolved: Map<WorkoutRef, ID>) => circuits.get(resolved.get(ref) ?? '')?.name ?? templateOf(ref)?.name;
/** Every workout of these challenges as it is on this phone, or as it will be once added, so a journey can be looked at before it starts. */
export function workoutsOf(refs: WorkoutRef[], circuits: Map<ID, Circuit>, resolved: Map<WorkoutRef, ID>, exMap: Map<ID, Exercise>): Map<WorkoutRef, Circuit> {
  return new Map(refs.flatMap((ref) => {
    const tpl = templateOf(ref);
    const c = circuits.get(resolved.get(ref) ?? '') ?? (tpl && circuitFromTemplate(tpl, (id) => exMap.get(id), 0));
    return c ? [[ref, c] as const] : [];
  }));
}
export const refKnown = (ref: WorkoutRef, resolved: Map<WorkoutRef, ID>) => resolved.has(ref) || !!templateOf(ref);

/** Your record with the shared definition joined in. The result is for reading only; nothing of the definition is stored with you. */
export function joinJourney(row: Journey, defs: Map<ID, JourneyDefinition>, tests: Assessment[], circuits: Circuit[], context?: RunContext): Journey {
  const def = row.defId ? defs.get(row.defId) : undefined;
  if (!def) return row;
  const joined = { ...row, run: { def, tests: tests.filter((a) => a.journeyId === row.id), circuits: resolveRefs(refsOf(def.challenges), circuits), context } } as GuidedJourney;
  const ids = [...new Set(route(joined).flatMap((c) => c.steps.flatMap((s) => joined.run.circuits.get(s.workout) ?? [])))];
  return { ...joined, name: def.name, objective: def.description, goal: def.category, difficulty: def.difficulty, icon: def.icon, color: def.color, workoutIds: ids, endDate: def.weeks ? addDays(row.startDate, def.weeks * 7 - 1) : undefined };
}

export async function joinJourneys(rows: Journey[]): Promise<Journey[]> {
  if (!rows.some((j) => j.defId)) return rows;
  const [defs, tests, circuits, schedule, equipment] = await Promise.all([definitions(), db.assessments.toArray(), db.circuits.toArray(), db.schedule.toArray(), db.equipment.toArray()]);
  const byId = new Map(defs.map((d) => [d.id, d]));
  // Only what guided journeys use: which of their workouts need something you don't have, and what you skipped.
  const refs = new Set(resolveRefs(refsOf(rows.flatMap((j) => byId.get(j.defId ?? '')?.challenges ?? [])), circuits).values());
  const used = circuits.filter((c) => refs.has(c.id));
  const off = new Set(equipment.filter((e) => !e.available && !e.deletedAt).map((e) => e.key));
  const lacking = new Set<ID>();
  if (off.size) {
    const needs = new Map((await db.exercises.bulkGet([...new Set(used.flatMap((c) => c.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId))))])).flatMap((e) => (e ? [[e.id, e.equipmentKeys] as const] : [])));
    for (const c of used) if (c.blocks.some((b) => b.exercises.some((x) => needs.get(x.exerciseId)?.some((k) => off.has(k))))) lacking.add(c.id);
  }
  const favourites = new Set(used.filter((c) => c.isFavorite).map((c) => c.id));
  const today = dayKey(Date.now());
  return rows.map((j) => {
    if (!j.defId) return j;
    const skips = new Map<ID, number[]>();
    for (const e of schedule) if (e.journeyId === j.id && !e.deletedAt && (e.status === 'skipped' || (e.status === 'planned' && e.date < today))) skips.set(e.workoutId, [...(skips.get(e.workoutId) ?? []), new Date(`${e.date}T12:00`).getTime()]);
    return joinJourney(j, byId, tests, circuits, { skips, lacking, favourites });
  });
}
export const loadJourneys = async () => joinJourneys((await db.journeys.toArray()).filter((j) => !j.deletedAt));
export const loadJourney = async (id: ID): Promise<Journey | undefined> => { const j = await db.journeys.get(id); return j && (await joinJourneys([j]))[0]; };

async function guided(id: ID): Promise<GuidedJourney | undefined> {
  const j = await loadJourney(id);
  return j && !j.deletedAt && isGuided(j) ? j : undefined;
}
const sessionsOf = (id: ID) => db.sessions.where('journeyId').equals(id).toArray();

/** Adds or brings back the workouts these challenges need. Existing ones are reused as they are. */
async function ensureWorkouts(challenges: ChallengeDef[], now = Date.now()) {
  const circuits = await db.circuits.toArray();
  const have = resolveRefs(refsOf(challenges), circuits);
  const exercises = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
  for (const ref of refsOf(challenges)) {
    if (have.has(ref)) continue;
    const gone = circuits.find((c) => c.deletedAt && (ref.startsWith('tpl:') ? c.templateKey === ref.slice(4) : c.id === ref));
    const tpl = templateOf(ref);
    if (gone) await db.circuits.update(gone.id, { deletedAt: undefined, updatedAt: now });
    else if (tpl) await db.circuits.add({ ...circuitFromTemplate(tpl, (id) => exercises.get(id), now), folderId: await folderId(tpl.folder ?? 'Ready-made', now) });
  }
}
async function folderId(name: string, now: number) {
  const folders: Folder[] = await db.folders.toArray();
  const found = folders.find((f) => !f.deletedAt && f.name === name);
  if (found) return found.id;
  const f: Folder = { id: ulid(), name, sortOrder: folders.length, createdAt: now, updatedAt: now };
  await db.folders.add(f);
  return f.id;
}

export const guidedRepo = {
  /** Enrols you, or opens the run you already have. Finished ones can be started again as a new run. */
  async enroll(defId: ID, now = Date.now()): Promise<ID | undefined> {
    const def = (await definitions()).find((d) => d.id === defId);
    if (!def) return;
    return db.transaction('rw', [db.journeys, db.circuits, db.exercises, db.folders], async () => {
      const running = (await db.journeys.toArray()).find((j) => j.defId === defId && !j.deletedAt && (j.status === 'active' || j.status === 'paused'));
      if (running) {
        if (running.status === 'paused') await db.journeys.update(running.id, { status: 'active', updatedAt: now });
        return running.id;
      }
      // Only personal fields: the rest is read from the definition.
      const j: Journey = { ...createJourney({ name: '', defId, startDate: dayKey(now) }, now) };
      await db.journeys.add(j);
      if (def.path === 'fixed') await ensureWorkouts(def.challenges, now);
      return j.id;
    });
  },
  /** Brings back workouts of this journey that were deleted. */
  async restoreWorkouts(id: ID) {
    const j = await guided(id);
    if (j) await db.transaction('rw', [db.circuits, db.exercises, db.folders], () => ensureWorkouts(route(j)));
  },
  /** Stores a test result (older ones stay) and says what it changed. */
  async recordAssessment(journeyId: ID, testId: ID, value: number, note?: string, now = Date.now(), more: Partial<Pick<Assessment, 'id' | 'source' | 'mediaId' | 'at'>> = {}): Promise<EngineEvent[]> {
    const j = await guided(journeyId);
    if (!j || !Number.isFinite(value) || !j.run.def.tests.some((x) => x.id === testId)) return [];
    const sessions = await sessionsOf(journeyId);
    const before = evaluate(j, sessions, now);
    await db.assessments.add({ id: ulid(), journeyId, testId, value, note: note?.trim() || undefined, at: now, createdAt: now, updatedAt: now, ...more });
    const after = await guidedRepo.advance(journeyId, now);
    return after ? changes(before, after) : [];
  },
  /** Takes a mistyped result out, with its photo or video. */
  async removeAssessment(id: ID) {
    const a = await db.assessments.get(id);
    if (!a) return;
    await db.transaction('rw', [db.assessments, db.media], async () => {
      if (a.mediaId) await db.media.delete(a.mediaId);
      await db.assessments.update(id, { deletedAt: Date.now(), mediaId: undefined, updatedAt: Date.now() });
    });
  },
  /** A recent result you already have for this test: from another journey, or the best set logged in a workout. */
  async knownResult(journeyId: ID, test: TestDef, now = Date.now()): Promise<KnownResult | undefined> {
    const from = now - KNOWN_DAYS * 86_400_000;
    const same = (await db.assessments.toArray()).filter((a) => !a.deletedAt && a.journeyId !== journeyId && a.testId === test.id && a.at >= from).sort((a, b) => b.at - a.at)[0];
    // The latest test beats a workout: it was done to find out.
    if (same) return { value: same.value, at: same.at, source: same.source ?? 'self', from: 'journey' };
    if (!test.exerciseId) return undefined;
    const kind = ({ reps: 'reps', time: 'time', weight: 'weight' } as Partial<Record<TestDef['kind'], string>>)[test.kind];
    const h = exerciseHistories(await db.sessions.where('startedAt').aboveOrEqual(from).toArray()).get(test.exerciseId);
    if (!h || h.kind !== kind) return undefined;
    return { value: test.kind === 'time' ? h.record.value / (test.unit.startsWith('min') ? 60_000 : 1000) : h.record.value, at: h.record.at, source: 'workout', from: 'workout' };
  },
  /** Uses every recent result you already have for tests without one here. Says how many were used. */
  async useKnownResults(journeyId: ID, now = Date.now()): Promise<number> {
    const list = await guidedRepo.knownResults(journeyId, now);
    for (const { test, known } of list) await guidedRepo.recordAssessment(journeyId, test.id, known.value, undefined, now, { source: known.source, at: known.at });
    return list.length;
  },
  async knownResults(journeyId: ID, now = Date.now()): Promise<{ test: TestDef; known: KnownResult }[]> {
    const j = await guided(journeyId);
    if (!j) return [];
    const open = j.run.def.tests.filter((x) => !j.run.tests.some((a) => a.testId === x.id && !a.deletedAt));
    return (await Promise.all(open.map(async (test) => ({ test, known: await guidedRepo.knownResult(journeyId, test, now) })))).flatMap((x) => (x.known ? [{ test: x.test, known: x.known }] : []));
  },
  /** Your way through a challenge that has several. Workouts done on another one keep counting. */
  async chooseTrack(journeyId: ID, challengeId: ID, trackId: ID, now = Date.now()) {
    const j = await guided(journeyId);
    if (!j?.run.def.challenges.find((c) => c.id === challengeId)?.tracks?.some((x) => x.id === trackId)) return;
    await db.journeys.update(journeyId, { tracks: { ...j.tracks, [challengeId]: { id: trackId, at: now } }, updatedAt: now });
  },
  /** Your yes or no to a proposal, or a change of your own. Progress is never touched. */
  async adjust(journeyId: ID, change: Change, accepted: boolean, by: Adjustment['by'], now = Date.now()) {
    await db.transaction('rw', db.journeys, async () => {
      const j = await db.journeys.get(journeyId);
      if (j?.defId) await db.journeys.update(journeyId, { adjustments: [...(j.adjustments ?? []), { id: ulid(), at: now, change, accepted, by }], updatedAt: now });
    });
  },
  /** Your choice of path; nothing else ever changes it. */
  async choosePath(journeyId: ID, ids: ID[], now = Date.now()) {
    const j = await guided(journeyId);
    if (!j) return;
    const known = ids.filter((id) => j.run.def.challenges.some((c) => c.id === id));
    await db.transaction('rw', [db.journeys, db.circuits, db.exercises, db.folders], async () => {
      await db.journeys.update(journeyId, { path: { ids: known, at: now }, updatedAt: now });
      await ensureWorkouts(j.run.def.challenges.filter((c) => known.includes(c.id)), now);
    });
    await guidedRepo.advance(journeyId, now);
  },
  /** "Keep my path": asks again only after a newer test. */
  async keepPath(journeyId: ID, now = Date.now()) {
    const j = await db.journeys.get(journeyId);
    if (j?.path) await db.journeys.update(journeyId, { path: { ...j.path, at: now }, updatedAt: now });
  },
  /** Evaluates the rules after an action and remembers what was unlocked. Running it twice changes nothing. */
  async advance(journeyId: ID, now = Date.now()) {
    const j = await guided(journeyId);
    if (!j) return;
    const state = evaluate(j, await sessionsOf(journeyId), now);
    const opened = [...new Set([...(j.opened ?? []), ...openedIds(state)])];
    // The last workout or target finishes the journey by itself.
    const finished = state.complete && j.status === 'active' ? { status: 'completed' as const, completedAt: j.completedAt ?? now } : {};
    if (opened.length !== (j.opened?.length ?? 0) || finished.status) await db.journeys.update(journeyId, { opened, ...finished, updatedAt: now });
    return state;
  },
};

export const definitionsRepo = {
  async save(d: JourneyDefinition) { await db.journeyDefs.put({ ...d, updatedAt: Date.now() }); },
  async setPublication(id: ID, publication: Publication) {
    const d = (await definitions()).find((x) => x.id === id);
    if (d) await definitionsRepo.save({ ...d, publication });
  },
  async duplicate(id: ID, name: (n: string) => string): Promise<ID | undefined> {
    const d = (await definitions()).find((x) => x.id === id);
    if (!d) return;
    const now = Date.now();
    const copy: JourneyDefinition = { ...structuredClone(d), id: `def_${ulid()}`, name: name(d.name), publication: 'draft', createdAt: now, updatedAt: now };
    await db.journeyDefs.add(copy);
    return copy.id;
  },
  /** Shipped journeys go back to the original. Your own can only go when nobody on this phone uses them. */
  async remove(id: ID): Promise<boolean> {
    if (!isShipped(id) && (await db.journeys.toArray()).some((j) => j.defId === id && !j.deletedAt)) return false;
    await db.journeyDefs.delete(id);
    return true;
  },
};
