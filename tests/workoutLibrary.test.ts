import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { visualsFor } from '../src/data/exerciseMedia';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { ALL_PRESETS } from '../src/data/seed/presetCircuits';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensureWorkoutLibrary, folderKey, loadLibrary } from '../src/data/seed/workoutLibrary';
import { canon } from '../src/data/sync/records';
import * as clock from '../src/domain/clock/playerClock';
import { isClosing, shownPhase } from '../src/domain/clock/shownPhase';
import { summarizeCircuit } from '../src/domain/summary/summary';
import { circuitFromLibrary } from '../src/domain/templates/library';
import { buildTimeline, timelineSec } from '../src/domain/timeline/buildTimeline';
import type { Exercise } from '../src/domain/types';

const exercises = new Map(EXERCISE_SEEDS.map((e) => [e.id, e as Exercise]));
const lib = await loadLibrary();
const circuits = lib.workouts.map((w) => circuitFromLibrary(lib, w, (id) => exercises.get(id)));
const seconds = (c: (typeof circuits)[number]) => summarizeCircuit(c, (id) => exercises.get(id)).totalSec;

describe('the workouts of the library', () => {
  it('are 427, each with its own name and id, also next to the other ready-made ones', () => {
    expect(circuits).toHaveLength(427);
    const names = [...circuits.map((c) => c.name), ...ALL_PRESETS.map((p) => p.name)].map((n) => n.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    expect(new Set(circuits.map((c) => c.id)).size).toBe(427);
  });

  it('use exercises of the library, none harder than the workout', () => {
    const rank = { beginner: 0, intermediate: 1, advanced: 2 };
    lib.workouts.forEach((w, i) => {
      const items = circuits[i].blocks.flatMap((b) => b.exercises);
      expect(items.length, w.name).toBe(w.circuits.flat().length);
      expect(new Set(items.map((x) => x.id)).size, w.name).toBe(items.length);
      for (const x of items) expect(rank[exercises.get(x.exerciseId)!.difficulty], `${w.name}: ${x.exerciseId}`).toBeLessThanOrEqual(rank[w.level]);
    });
  });

  it('last as long as planned, the same on the card and in the player', () => {
    const count: Record<number, number> = {};
    for (const c of circuits) {
      const s = seconds(c);
      count[s / 60] = (count[s / 60] ?? 0) + 1;
      expect(timelineSec(buildTimeline(c)), c.name).toBe(s);
      const said = /^(\d+)-minute/.exec(c.name);
      if (said) expect(s, c.name).toBe(Number(said[1]) * 60);
    }
    expect(count).toEqual({ 8: 304, 10: 72, 13: 3, 15: 39, 20: 3, 25: 3, 30: 3 });
  });

  it('give every exercise 40 s, both sides included, with the change in the middle', () => {
    const c = circuits.find((x) => x.blocks.some((b) => b.exercises.some((e) => e.splitSides)))!;
    const tl = buildTimeline(c);
    const i = tl.phases.findIndex((p) => p.kind === 'sideSwitch');
    expect(tl.phases.slice(i - 1, i + 2).map((p) => [p.kind, p.side, p.durationMs])).toEqual([['work', 'left', 18_000], ['sideSwitch', 'right', 4_000], ['work', 'right', 18_000]]);
  });

  it('say how hard, and what to set up', () => {
    for (const c of circuits) expect(c.description!.length, c.name).toBeGreaterThan(40);
    expect(circuits.find((c) => c.name === 'Cable Core Control (Intermediate)')!.description).toMatch(/\nSet up: adjustable pulley with attachments\.$/);
    expect(JSON.stringify(circuits)).not.toMatch(/illustration/i);
  });
});

describe('the closing countdown', () => {
  const c = circuits[0];
  const tl = buildTimeline(c);
  const last = tl.phases.at(-1)!;
  it('is the only rest without an exercise after it', () => {
    expect(last).toMatchObject({ kind: 'rest', durationMs: c.finishSec! * 1000 });
    expect(tl.phases.filter(isClosing)).toEqual([last]);
    expect(shownPhase(tl, last.index).exerciseId).toBeUndefined();
  });
  it('ends the workout by itself, also when breaks wait for a tap', () => {
    const at = { ...clock.startPlayer(0), phaseIndex: last.index };
    expect(clock.isFinished(clock.tick(tl, at, 9_000, true).state)).toBe(false);
    expect(clock.isFinished(clock.tick(tl, at, 10_000, true).state)).toBe(true);
    expect(clock.isFinished(clock.next(tl, at, 1_000).state)).toBe(true);
  });
  it('goes back to the last exercise', () => {
    const at = { ...clock.startPlayer(0), phaseIndex: last.index };
    expect(tl.phases[clock.previous(tl, at, 1_000).state.phaseIndex].exerciseId).toBe(tl.phases.filter((p) => p.kind === 'work').at(-1)!.exerciseId);
  });
});

describe('adding the library', () => {
  beforeEach(async () => { await db.delete(); await db.open(); await ensureSeeded(db); });
  const dump = async () => canon((await db.circuits.toArray()).filter((c) => c.id.startsWith('tpl_la40-')));

  it('happens once, gives the same text in every browser, and leaves deleted ones out', async () => {
    await ensureWorkoutLibrary(db, 1_000);
    const first = await dump();
    expect(await db.circuits.count()).toBe(427);
    await db.circuits.delete(circuits[3].id);
    await ensureWorkoutLibrary(db, 2_000);
    expect(await db.circuits.count()).toBe(426);
    await db.delete(); await db.open(); await ensureSeeded(db);
    await ensureWorkoutLibrary(db, 9_999);
    expect(await dump()).toBe(first);
  });

  it('keeps what is there already: your changes, a deleted workout, a renamed and a deleted folder', async () => {
    const [mine, gone] = circuits;
    await db.circuits.bulkAdd([{ ...mine, name: 'Mine now', updatedAt: 5 }, { ...gone, deletedAt: 5 }]);
    await db.folders.bulkAdd([
      { id: folderKey('Hip Mobility'), name: 'My hips', sortOrder: 0, createdAt: 1, updatedAt: 1 },
      { id: folderKey('Strength sets'), name: 'Strength sets', sortOrder: 1, createdAt: 1, updatedAt: 1, deletedAt: 5 },
      { id: 'own', name: 'ready-made', sortOrder: 2, createdAt: 1, updatedAt: 1 },
    ]);
    await ensureWorkoutLibrary(db);
    expect((await db.circuits.get(mine.id))!.name).toBe('Mine now');
    expect((await db.circuits.get(gone.id))!.deletedAt).toBe(5);
    const inFolder = async (name: string) => new Set((await db.circuits.bulkGet(lib.workouts.filter((w) => lib.folders[w.folder] === name).map((w) => `tpl_${w.id}`))).filter((c) => ![mine.id, gone.id].includes(c!.id)).map((c) => c!.folderId));
    expect(await inFolder('Hip Mobility')).toEqual(new Set([folderKey('Hip Mobility')]));
    expect(await inFolder('Strength sets')).toEqual(new Set([undefined]));
    expect(await inFolder('Ready-made')).toEqual(new Set(['own']));
  });
});

it('Bench Hip Rotation shows the drawing, whose person stands as the steps say', () => {
  const v = visualsFor('ex_bench-hip-rotation', undefined, 'realistic');
  expect(JSON.stringify(v)).not.toContain('c5d2b3d09f67');
  expect(v).toEqual(visualsFor('ex_bench-hip-rotation', undefined, 'illustrated'));
});
