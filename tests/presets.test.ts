import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { PRESET_TEMPLATES } from '../src/domain/templates/presets';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { buildTimeline } from '../src/domain/timeline/buildTimeline';

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureSeeded(db);
});

describe('ready-made circuits', () => {
  it('every exercise exists, is timed 40 s and not one-sided; 20 exercises each', () => {
    const ids = new Map(EXERCISE_SEEDS.map((e) => [e.id, e]));
    for (const p of PRESET_TEMPLATES) {
      const items = p.blocks.flatMap((b) => Array.from({ length: b.rounds }, () => b.items).flat());
      expect(items.length, p.name).toBe(20);
      for (const it of items) {
        expect(ids.has(it.id), it.id).toBe(true);
        expect(ids.get(it.id)!.isUnilateral, it.id).toBe(false);
        expect(it.durationSec).toBe(40);
      }
    }
  });

  it('adds all six once into a Ready-made folder, with 30 s get ready', async () => {
    await ensurePresetCircuits(db);
    await ensurePresetCircuits(db);
    const rm = (await db.folders.toArray()).find((f) => f.name === 'Ready-made')!;
    const cs = (await db.circuits.toArray()).filter((c) => c.folderId === rm.id);
    expect(cs.map((c) => c.name).sort()).toEqual(['ABS-01', 'ABS-02', 'CARDIO-01', 'CARDIO-02', 'FULL-01', 'FULL-02', 'MIX-01', 'MIX-02']);
    const folders = [rm];
    for (const c of cs) {
      expect(c.folderId).toBe(folders[0].id);
      expect(c.getReadySec).toBe(30);
      expect(c.blocks.flatMap((b) => b.exercises)).toHaveLength(c.name.startsWith('MIX') ? 20 : 10);
    }
  });

  it('does not bring back a deleted one', async () => {
    await ensurePresetCircuits(db);
    const abs = (await db.circuits.toArray()).find((c) => c.name === 'ABS-01')!;
    await db.circuits.delete(abs.id);
    await ensurePresetCircuits(db);
    expect((await db.circuits.toArray()).some((c) => c.name === 'ABS-01')).toBe(false);
  });

  it('timeline: 2 minute rest between the two rounds', async () => {
    await ensurePresetCircuits(db);
    for (const c of (await db.circuits.toArray()).filter((x) => PRESET_TEMPLATES.some((p) => p.key === x.templateKey))) {
      const tl = buildTimeline(c);
      const long = tl.phases.filter((p) => p.kind === 'roundRest' || p.kind === 'blockRest');
      expect(long.map((p) => p.durationMs), c.name).toEqual([120_000]);
      expect(tl.phases[0].durationMs).toBe(30_000);
      expect(tl.phases.filter((p) => p.kind === 'work').every((p) => p.durationMs === 40_000)).toBe(true);
      expect(tl.phases.filter((p) => p.kind === 'rest').every((p) => p.durationMs === 20_000)).toBe(true);
    }
  });
});

describe('ready-made circuit lengths', () => {
  it('no side switches: same 21:50 for every one', async () => {
    await ensurePresetCircuits(db);
    for (const c of (await db.circuits.toArray()).filter((x) => PRESET_TEMPLATES.some((p) => p.key === x.templateKey))) {
      const tl = buildTimeline(c);
      expect(tl.phases.some((p) => p.kind === 'sideSwitch'), c.name).toBe(false);
      expect(tl.totalTimedMs, c.name).toBe(1_310_000);
    }
  });
});
