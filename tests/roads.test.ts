import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { journeysRepo } from '../src/data/repositories';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { ROAD_TEMPLATES } from '../src/domain/templates/roads';
import { ROAD_JOURNEYS } from '../src/domain/journey/roads';
import { dayKey } from '../src/domain/history/stats';
import { daysBetween } from '../src/domain/journey/journey';

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureSeeded(db);
});

describe('Road to… journeys', () => {
  it('every workout uses exercises from the library', () => {
    const ids = new Set(EXERCISE_SEEDS.map((e) => e.id));
    for (const t of ROAD_TEMPLATES) for (const b of t.blocks) for (const it of b.items) expect(ids.has(it.id), `${t.name}: ${it.id}`).toBe(true);
  });

  it('adds 19 workouts into "Journey workouts" and 10 paused journeys whose workouts all exist', async () => {
    await ensurePresetCircuits(db);
    const folder = (await db.folders.toArray()).find((f) => f.name === 'Journey workouts')!;
    expect(await db.circuits.where('folderId').equals(folder.id).count()).toBe(19);
    const js = await db.journeys.toArray();
    expect(js.map((j) => j.name).sort()).toEqual(ROAD_JOURNEYS.map((j) => j.name).sort());
    const circuitIds = new Set((await db.circuits.toArray()).map((c) => c.id));
    for (const j of js) {
      const tpl = ROAD_JOURNEYS.find((t) => t.key === j.templateKey)!;
      expect(j.status).toBe('paused');
      expect(j.workoutIds, j.name).toHaveLength(tpl.workouts.length);
      expect(j.workoutIds.every((id) => circuitIds.has(id))).toBe(true);
    }
    // MIX/ABS/CARDIO workouts are shared with Six-Pack, not copied
    const six = js.find((j) => j.templateKey === 'road-six-pack')!;
    const abs01 = (await db.circuits.toArray()).filter((c) => c.name === 'ABS-01');
    expect(abs01).toHaveLength(1);
    expect(six.workoutIds).toContain(abs01[0].id);
  });

  it('never re-adds a deleted journey', async () => {
    await ensurePresetCircuits(db);
    const j = (await db.journeys.toArray())[0];
    await db.journeys.delete(j.id);
    await ensurePresetCircuits(db);
    expect(await db.journeys.get(j.id)).toBeUndefined();
    expect(await db.journeys.count()).toBe(13);
  });

  it('starting a paused journey moves its dates to today and keeps its length', async () => {
    await ensurePresetCircuits(db, new Date(2026, 0, 1).getTime());
    const j = (await db.journeys.toArray()).find((x) => x.templateKey === 'road-50-push-ups')!;
    await journeysRepo.setStatus(j.id, 'active', new Date(2026, 1, 10).getTime());
    const got = (await db.journeys.get(j.id))!;
    expect(got.status).toBe('active');
    expect(got.startDate).toBe(dayKey(new Date(2026, 1, 10).getTime()));
    expect(daysBetween(got.startDate, got.endDate!)).toBe(55);
  });
});
