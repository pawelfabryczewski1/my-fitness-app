import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { db, FitnessDB } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { exercisesRepo } from '../src/data/repositories';
import {
  currentExplainer, explainersRepo, exportExplainerEdits, exportSuggestions, importExplainerEdits, importSuggestions, suggestionsRepo,
} from '../src/data/explainers';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { SEED_EXPLAINERS } from '../src/data/seed/explainers';
import { fixFor } from '../src/data/seed/explainers/fixes';
import { LINKS } from '../src/data/seed/explainers/links';
import { familyDefaults } from '../src/data/seed/explainers/families';
import {
  availableTabs, diagramFrames, embedUrl, formatTimestamp, fromLegacy, normaliseVideos, orderedVideos, parseTimestamp, parseVideoPicks, parseYouTube,
  resolveExplainer, syncFromLegacy, validateExplainer,
} from '../src/domain/explainer/explainer';
import { blankExercise } from '../src/domain/exercise/custom';
import { CLIPS } from '../src/animation/rig/clips';
import { EXERCISE_RIG } from '../src/animation/rig/exerciseClips';
import { diagramPose, solve } from '../src/animation/rig/rig';
import type { Exercise, ExplainerVideo } from '../src/domain/types';

const vid = (o: Partial<ExplainerVideo> = {}): ExplainerVideo => ({ youtubeId: 'dQw4w9WgXcQ', url: 'https://youtu.be/dQw4w9WgXcQ', title: 'T', channel: 'C', isRecommended: false, ...o });

describe('reviewed video picks', () => {
  it('reads names, links and times, and skips the rest', () => {
    const { picks, problems } = parseVideoPicks("My picks\nChild's Pose: https://youtu.be/dQw4w9WgXcQ | start to end\nCat-Cow: https://youtu.be/dQw4w9WgXcQ | 0:05 to 1:21\nPancake: https://youtu.be/dQw4w9WgXcQ | 0 to 6:30\nPlank: find another\n");
    expect(problems).toEqual([]);
    expect(picks).toEqual([
      { name: "Child's Pose", youtubeId: 'dQw4w9WgXcQ' },
      { name: 'Cat-Cow', youtubeId: 'dQw4w9WgXcQ', startSec: 5, endSec: 81 },
      { name: 'Pancake', youtubeId: 'dQw4w9WgXcQ', endSec: 390 },
    ]);
  });
  it('reports lines it cannot read', () => {
    expect(parseVideoPicks('Plank: https://vimeo.com/1 | start to end\nSquat: https://youtu.be/dQw4w9WgXcQ | soon to end').problems).toHaveLength(2);
  });
});

describe('YouTube links', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ', undefined],
    ['https://youtu.be/dQw4w9WgXcQ?t=42', 'dQw4w9WgXcQ', 42],
    ['youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ', undefined],
    ['https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=1m35s', 'dQw4w9WgXcQ', 95],
    ['https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=10', 'dQw4w9WgXcQ', 10],
    ['https://www.youtube.com/live/dQw4w9WgXcQ', 'dQw4w9WgXcQ', undefined],
  ])('parses %s', (url, id, start) => {
    expect(parseYouTube(url)).toEqual({ youtubeId: id, ...(start ? { startSec: start } : {}) });
  });
  it.each(['', 'hello', 'https://vimeo.com/123', 'https://youtube.com/watch?v=short', 'https://evil.com/watch?v=dQw4w9WgXcQ'])('rejects %s', (url) => {
    expect(parseYouTube(url)).toBeNull();
  });
  it('embeds privacy-enhanced with start and end, captions on', () => {
    const u = new URL(embedUrl({ youtubeId: 'dQw4w9WgXcQ', startSec: 42, endSec: 95 }));
    expect(u.hostname).toBe('www.youtube-nocookie.com');
    expect(u.pathname).toBe('/embed/dQw4w9WgXcQ');
    expect(u.searchParams.get('start')).toBe('42');
    expect(u.searchParams.get('end')).toBe('95');
    expect(u.searchParams.get('cc_load_policy')).toBe('1');
  });
  it('reads and writes timestamps', () => {
    expect(parseTimestamp('1:35')).toBe(95);
    expect(parseTimestamp('1:02:05')).toBe(3725);
    expect(parseTimestamp('95')).toBe(95);
    expect(parseTimestamp('2m')).toBe(120);
    expect(parseTimestamp('')).toBeUndefined();
    expect(parseTimestamp('abc')).toBeUndefined();
    expect(formatTimestamp(95)).toBe('1:35');
    expect(formatTimestamp(3725)).toBe('1:02:05');
    expect(formatTimestamp(undefined)).toBe('');
  });
});

describe('explainer rules', () => {
  const base = fromLegacy({ instructions: ['a', 'b', 'c'], formCues: ['x'], commonMistakes: ['m'] });
  it('limits videos to one recommended and two alternatives', () => {
    expect(validateExplainer({ ...base, videos: [vid(), vid(), vid(), vid({ isRecommended: true })] }).map((p) => p.field)).toContain('videos');
    expect(validateExplainer({ ...base, videos: [vid(), vid()] }).some((p) => p.message.includes('recommended'))).toBe(true);
    expect(validateExplainer({ ...base, videos: normaliseVideos([vid(), vid()]) })).toEqual([]);
    expect(normaliseVideos([vid(), vid({ isRecommended: true, title: 'R' })]).map((v) => v.isRecommended)).toEqual([false, true]);
    expect(orderedVideos(normaliseVideos([vid(), vid({ isRecommended: true, title: 'R' })]))[0].title).toBe('R');
  });
  it('checks end after start and the tempo format', () => {
    expect(validateExplainer({ ...base, videos: [vid({ isRecommended: true, startSec: 50, endSec: 40 })] })).toHaveLength(1);
    expect(validateExplainer({ ...base, tempo: '3-1-1' })).toEqual([]);
    expect(validateExplainer({ ...base, tempo: 'slow' })).toHaveLength(1);
  });
  it('shows only sections with content', () => {
    expect(availableTabs(base, true)).toEqual(['guide', 'steps']);
    expect(availableTabs({ ...base, videos: [vid({ isRecommended: true })] }, true)).toEqual(['guide', 'steps', 'video']);
    expect(availableTabs({ ...fromLegacy({ instructions: [], formCues: [], commonMistakes: [] }) }, false)).toEqual([]);
  });
  it('fills diagram gaps from the animation with default captions', () => {
    const f = diagramFrames(base);
    expect(f.map((x) => x.source)).toEqual([{ kind: 'rig', pose: 'start' }, { kind: 'rig', pose: 'peak' }, { kind: 'rig', pose: 'end' }]);
    expect(f.every((x) => x.caption.length > 0)).toBe(true);
  });
  it('custom exercises use their own explainer; built-ins use the admin edit, else the seed', () => {
    const custom: Exercise = { ...blankExercise(), name: 'Mine', instructions: ['s'], explainer: { ...base, summary: 'own' } };
    expect(resolveExplainer(custom, { edit: { ...base, summary: 'admin' } }).summary).toBe('own');
    const builtIn: Exercise = { ...custom, isCustom: false, explainer: undefined };
    expect(resolveExplainer(builtIn, { seed: { summary: 'seed' } }).summary).toBe('seed');
    expect(resolveExplainer(builtIn, { seed: { summary: 'seed' }, edit: { ...base, summary: 'admin' } }).summary).toBe('admin');
  });
  it('keeps fixes when the exercise editor changes the mistakes', () => {
    const ex: Exercise = { ...blankExercise(), commonMistakes: ['Rushing', 'New one'], explainer: { ...base, mistakes: [{ mistake: 'rushing', fix: 'Slow down' }] } };
    expect(syncFromLegacy(ex).mistakes).toEqual([{ mistake: 'Rushing', fix: 'Slow down' }, { mistake: 'New one', fix: '' }]);
  });
});

describe('built-in explainer content', () => {
  const ids = new Set(EXERCISE_SEEDS.map((s) => s.id));
  const byId = new Map(EXERCISE_SEEDS.map((s) => [s.id, s]));
  it('gives every built-in a summary, and every mistake a fix', () => {
    for (const s of EXERCISE_SEEDS) {
      const x = SEED_EXPLAINERS[s.id];
      expect(x?.summary, s.name).toMatch(/\.$/);
      expect(x.fixes, s.name).toHaveLength(s.commonMistakes.length);
      for (const m of s.commonMistakes) expect(fixFor(m), `${s.name}: ${m}`).not.toBe('');
    }
  });
  it('gives nearly every built-in breathing advice, and tempo only to rep work', () => {
    const withBreathing = EXERCISE_SEEDS.filter((s) => SEED_EXPLAINERS[s.id].breathing).length;
    expect(withBreathing / EXERCISE_SEEDS.length).toBeGreaterThan(0.98);
    for (const s of EXERCISE_SEEDS) {
      const tempo = familyDefaults(s).tempo;
      if (tempo) {
        expect(s.defaultMode, s.name).toBe('reps');
        expect(tempo).toMatch(/^\d+(-\d+){2}$/);
      }
    }
  });
  it('links easier and harder exercises that exist, in the right direction', () => {
    const rank = { beginner: 0, intermediate: 1, advanced: 2 };
    for (const [id, l] of Object.entries(LINKS)) {
      expect(ids.has(id)).toBe(true);
      const a = byId.get(id)!;
      if (l.regressionId) { expect(ids.has(l.regressionId)).toBe(true); expect(l.regressionId).not.toBe(id); expect(rank[byId.get(l.regressionId)!.difficulty]).toBeLessThanOrEqual(rank[a.difficulty]); }
      if (l.progressionId) { expect(ids.has(l.progressionId)).toBe(true); expect(l.progressionId).not.toBe(id); expect(rank[byId.get(l.progressionId)!.difficulty]).toBeGreaterThanOrEqual(rank[a.difficulty]); }
    }
    expect(Object.keys(LINKS).length).toBeGreaterThan(400);
  });
  it('draws a 3-step diagram for every animated exercise', () => {
    let n = 0;
    for (const s of EXERCISE_SEEDS) {
      const rig = EXERCISE_RIG[s.id.slice(3)];
      if (!rig) continue;
      const clip = CLIPS[rig.clip];
      expect(clip, s.name).toBeDefined();
      for (const step of ['start', 'peak', 'end'] as const) {
        const sk = solve(diagramPose(clip, step).pose, clip.view);
        for (const p of Object.values(sk)) expect(p.every(Number.isFinite), `${s.name} ${step}`).toBe(true);
      }
      n++;
    }
    expect(n).toBe(EXERCISE_SEEDS.length);
  });
});

describe('explainer storage', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    await ensureSeeded(db);
  });

  it('admin edits replace the built-in version, survive export/import, and reset', async () => {
    const ex = (await db.exercises.get('ex_goblet-squat'))!;
    const seeded = await currentExplainer(ex);
    expect(seeded.summary).toBeTruthy();
    expect(seeded.mistakes.every((m) => m.fix)).toBe(true);
    await explainersRepo.saveEdit(ex.id, { ...seeded, summary: 'Edited', videos: [vid(), vid()] });
    const edited = await currentExplainer(ex);
    expect(edited.summary).toBe('Edited');
    expect(edited.updatedBy).toBe('admin');
    expect(edited.videos.filter((v) => v.isRecommended)).toHaveLength(1);
    const file = await exportExplainerEdits();
    await explainersRepo.resetEdit(ex.id);
    expect((await currentExplainer(ex)).summary).toBe(seeded.summary);
    expect(await importExplainerEdits(JSON.parse(JSON.stringify(file)))).toBe(1);
    expect(await importExplainerEdits(JSON.parse(JSON.stringify(file)))).toBe(0);
    expect((await currentExplainer(ex)).summary).toBe('Edited');
  });

  it('your own exercise keeps its explainer, and "Make my version" copies the whole thing', async () => {
    const copy = (await exercisesRepo.duplicate('ex_goblet-squat'))!;
    expect(copy.isCustom).toBe(true);
    expect(copy.explainer?.summary).toBeTruthy();
    expect(copy.explainer?.updatedBy).toBe('me');
    const e = await currentExplainer(copy);
    await explainersRepo.saveCustom(copy, { ...e, cues: ['Mine'], videos: [vid()] });
    const saved = (await db.exercises.get(copy.id))!;
    expect(saved.explainer?.cues).toEqual(['Mine']);
    expect(saved.formCues).toEqual(['Mine']);
    expect(saved.explainer?.videos[0].isRecommended).toBe(true);
    await expect(explainersRepo.saveCustom({ ...saved, isCustom: false }, e)).rejects.toThrow();
  });

  it('suggestions: shared as a file, imported once into the review queue, approved video is added', async () => {
    const s = await suggestionsRepo.add({ exercise: { id: 'ex_push-up', name: 'Push-up' }, kind: 'video', video: vid({ title: 'Push-up form' }) });
    const file = JSON.parse(JSON.stringify(await exportSuggestions()));
    expect(file.suggestions).toHaveLength(1);
    await db.explainerSuggestions.clear();
    expect(await importSuggestions(file)).toBe(1);
    expect(await importSuggestions(file)).toBe(0);
    const queued = (await db.explainerSuggestions.get(s.id))!;
    expect(queued.received).toBe(true);
    const ex = (await db.exercises.get('ex_push-up'))!;
    // Shipped videos can change, so start from an explainer without any.
    await suggestionsRepo.approveVideo(queued, { ...(await currentExplainer(ex)), videos: [] }, ex);
    expect((await db.explainerSuggestions.get(s.id))!.status).toBe('approved');
    const after = await currentExplainer(ex);
    expect(after.videos.map((v) => [v.title, v.isRecommended])).toEqual([['Push-up form', true]]);
    // Next to an existing video, that one stays the recommended one.
    await suggestionsRepo.approveVideo(queued, { ...after, videos: [vid({ title: 'Shipped', isRecommended: true })] }, ex);
    expect((await currentExplainer(ex)).videos.map((v) => [v.title, v.isRecommended])).toEqual([['Shipped', true], ['Push-up form', false]]);
    await expect(suggestionsRepo.approveVideo(queued, { ...after, videos: [vid(), vid(), vid()] }, ex)).rejects.toThrow('full');
    await expect(importSuggestions({ nope: true })).rejects.toThrow();
  });
});

describe('database upgrade to v3', () => {
  it('builds explainers for your own exercises from their steps, cues and mistakes', async () => {
    const name = 'upgrade-test';
    await Dexie.delete(name);
    const old = new Dexie(name);
    old.version(2).stores({
      exercises: 'id, name, *categoryKeys, *equipmentKeys, difficulty, isFavorite, lastUsedAt, isCustom',
      categories: 'id, &key, group', equipment: 'id, &key, available', circuits: 'id, name, folderId, isFavorite, *tags, updatedAt',
      folders: 'id, sortOrder', sessions: 'id, circuitId, startedAt, journeyId', media: 'id', settings: 'id', journeys: 'id, status, *workoutIds, updatedAt',
    });
    await old.open();
    await old.table('exercises').bulkAdd([
      { ...blankExercise(), id: 'c1', name: 'Mine', isCustom: true, instructions: ['Do it'], formCues: ['Tall'], commonMistakes: ['Rushing'], updatedAt: 5 },
      { ...blankExercise(), id: 'ex_builtin', name: 'Built', isCustom: false, instructions: ['x'], formCues: [], commonMistakes: [] },
    ]);
    old.close();
    const fresh = new FitnessDB(name);
    await fresh.open();
    const mine = (await fresh.exercises.get('c1'))!;
    expect(mine.explainer).toMatchObject({ steps: ['Do it'], cues: ['Tall'], mistakes: [{ mistake: 'Rushing', fix: '' }], updatedBy: 'me', updatedAt: 5 });
    expect((await fresh.exercises.get('ex_builtin'))!.explainer).toBeUndefined();
    expect(await fresh.explainerEdits.count()).toBe(0);
    fresh.close();
  });
});
