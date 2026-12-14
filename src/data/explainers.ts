import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { db } from './db';
import { newId } from '../domain/circuit/factory';
import { legacyFields, normaliseVideos, resolveExplainer, type SeedExplainerExtras } from '../domain/explainer/explainer';
import { isExplainerEditsFile, type ExplainerEditsFile } from './explainerFiles';
import type { Exercise, ExerciseExplainer, ExplainerSuggestion, ExplainerVideo, SuggestionStatus } from '../domain/types';

// ---------- built-in content (lazy chunk, precached for offline) ----------
interface SeedMap { extras: Record<string, SeedExplainerExtras>; shipped: Record<string, ExerciseExplainer> }
let seedPromise: Promise<SeedMap> | null = null;
let seedCache: SeedMap | null = null;

export function loadSeedExplainers(): Promise<SeedMap> {
  seedPromise ??= import('./seed/explainers').then((m) => (seedCache = { extras: m.SEED_EXPLAINERS, shipped: m.SHIPPED }));
  return seedPromise;
}

/** Warm the chunk when the app is idle so the panel opens instantly. */
export function preloadExplainers(): void {
  const go = () => void loadSeedExplainers().catch(() => { seedPromise = null; });
  if ('requestIdleCallback' in window) window.requestIdleCallback(go, { timeout: 4000 });
  else setTimeout(go, 1500);
}

/** Built-in content for one exercise; undefined until the chunk has loaded. */
export function useSeedExplainer(id: string | undefined): { extras?: SeedExplainerExtras; shipped?: ExerciseExplainer } | undefined {
  const [map, setMap] = useState<SeedMap | null>(seedCache);
  useEffect(() => {
    if (!map) void loadSeedExplainers().then(setMap).catch(() => undefined);
  }, [map]);
  return id && map ? { extras: map.extras[id], shipped: map.shipped[id] } : undefined;
}

export const useExplainerEdit = (id: string | undefined) =>
  useLiveQuery(async () => (id ? ((await db.explainerEdits.get(id)) ?? null) : null), [id]);

/** The explainer the panel shows: your own, the admin edit, or the built-in one. */
export function useExplainer(ex: Exercise | undefined): ExerciseExplainer | undefined {
  const seed = useSeedExplainer(ex && !ex.isCustom ? ex.id : undefined);
  const edit = useExplainerEdit(ex && !ex.isCustom ? ex.id : undefined);
  if (!ex) return undefined;
  return resolveExplainer(ex, { seed: seed?.extras, edit: newer(edit?.explainer, seed?.shipped) });
}

const newer = (a?: ExerciseExplainer, b?: ExerciseExplainer) => (a && b ? (a.updatedAt >= b.updatedAt ? a : b) : (a ?? b));

/** Same as useExplainer, outside React. */
export async function currentExplainer(ex: Exercise): Promise<ExerciseExplainer> {
  if (ex.isCustom) return resolveExplainer(ex);
  const [seed, edit] = await Promise.all([loadSeedExplainers().catch(() => null), db.explainerEdits.get(ex.id)]);
  return resolveExplainer(ex, { seed: seed?.extras[ex.id], edit: newer(edit?.explainer, seed?.shipped[ex.id]) });
}

// ---------- writes ----------
export const explainersRepo = {
  /** Admin: save the explainer of a built-in exercise. */
  async saveEdit(exerciseId: string, explainer: ExerciseExplainer, now = Date.now()) {
    await db.explainerEdits.put({ id: exerciseId, explainer: { ...explainer, videos: normaliseVideos(explainer.videos), updatedAt: now, updatedBy: 'admin' } });
  },
  /** Admin: go back to the built-in version. */
  async resetEdit(exerciseId: string) {
    await db.explainerEdits.delete(exerciseId);
  },
  /** Your own exercise: the explainer, plus the older fields kept in step for export and the player cue line. */
  async saveCustom(ex: Exercise, explainer: ExerciseExplainer, now = Date.now()) {
    if (!ex.isCustom) throw new Error('built-in exercises are edited in admin mode');
    const next = { ...explainer, videos: normaliseVideos(explainer.videos), updatedAt: now, updatedBy: 'me' };
    await db.exercises.update(ex.id, { explainer: next, ...legacyFields(next), updatedAt: now });
  },
};

// ---------- admin edit files (fold into the built-in library) ----------
export async function exportExplainerEdits(): Promise<ExplainerEditsFile> {
  return { app: 'levelapp', kind: 'explainer-edits', version: 1, exportedAt: new Date().toISOString(), edits: await db.explainerEdits.toArray() };
}

/** Adds or updates edits; a newer edit on this phone wins. */
export async function importExplainerEdits(data: unknown): Promise<number> {
  if (!isExplainerEditsFile(data)) throw new Error('not an explainer file');
  let n = 0;
  await db.transaction('rw', db.explainerEdits, async () => {
    for (const e of data.edits) {
      if (!e?.id || !e.explainer) continue;
      const prev = await db.explainerEdits.get(e.id);
      if (prev && prev.explainer.updatedAt >= e.explainer.updatedAt) continue;
      await db.explainerEdits.put(e);
      n++;
    }
  });
  return n;
}

// ---------- suggestions ----------
export const useSuggestions = (exerciseId?: string) =>
  useLiveQuery(async () => {
    const all = exerciseId ? await db.explainerSuggestions.where('exerciseId').equals(exerciseId).toArray() : await db.explainerSuggestions.toArray();
    return all.filter((s) => !s.deletedAt).sort((a, b) => b.createdAt - a.createdAt);
  }, [exerciseId], undefined);

export const suggestionsRepo = {
  async add(input: { exercise: Pick<Exercise, 'id' | 'name'>; kind: 'video' | 'correction'; video?: ExplainerVideo; text?: string }, now = Date.now()): Promise<ExplainerSuggestion> {
    const s: ExplainerSuggestion = {
      id: newId(), createdAt: now, updatedAt: now,
      exerciseId: input.exercise.id, exerciseName: input.exercise.name,
      kind: input.kind, video: input.video, text: input.text?.trim() || undefined,
      status: 'submitted',
    };
    await db.explainerSuggestions.add(s);
    return s;
  },
  async setStatus(id: string, status: SuggestionStatus, reviewNote?: string) {
    await db.explainerSuggestions.update(id, { status, reviewNote: reviewNote?.trim() || undefined, updatedAt: Date.now() });
  },
  async remove(id: string) {
    await db.explainerSuggestions.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
  },
  /** Admin: approving a video adds it to the exercise's explainer (as recommended if it has none). */
  async approveVideo(s: ExplainerSuggestion, current: ExerciseExplainer, ex: Exercise | undefined) {
    if (!s.video) throw new Error('no video');
    if (current.videos.length >= 3) throw new Error('full');
    const video = { ...s.video, isRecommended: current.videos.length === 0 };
    const next = { ...current, videos: [...current.videos, video] };
    if (ex?.isCustom) await explainersRepo.saveCustom(ex, next);
    else await explainersRepo.saveEdit(s.exerciseId, next);
    await this.setStatus(s.id, 'approved');
  },
};

export interface SuggestionsFile {
  app: 'levelapp';
  kind: 'explainer-suggestions';
  version: 1;
  exportedAt: string;
  suggestions: ExplainerSuggestion[];
}

export async function exportSuggestions(ids?: string[]): Promise<SuggestionsFile> {
  const all = (await db.explainerSuggestions.toArray()).filter((s) => !s.deletedAt && !s.received && (!ids || ids.includes(s.id)));
  return { app: 'levelapp', kind: 'explainer-suggestions', version: 1, exportedAt: new Date().toISOString(), suggestions: all };
}

export function isSuggestionsFile(x: unknown): x is SuggestionsFile {
  const f = x as SuggestionsFile;
  return !!f && f.app === 'levelapp' && f.kind === 'explainer-suggestions' && Array.isArray(f.suggestions);
}

/** Admin: adds suggestions from someone's file to the review queue (same id twice is skipped). */
export async function importSuggestions(data: unknown): Promise<number> {
  if (!isSuggestionsFile(data)) throw new Error('not a suggestions file');
  let n = 0;
  await db.transaction('rw', db.explainerSuggestions, async () => {
    for (const s of data.suggestions) {
      if (!s?.id || !s.exerciseId || (await db.explainerSuggestions.get(s.id))) continue;
      await db.explainerSuggestions.add({ ...s, status: 'submitted', received: true, updatedAt: Date.now() });
      n++;
    }
  });
  return n;
}
