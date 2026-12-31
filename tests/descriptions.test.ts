import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ALL_PRESETS, describePresets, ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { DESCRIPTIONS } from '../src/domain/templates/descriptions';
import { GUIDED_TEMPLATES } from '../src/domain/templates/guided';
import { BASE_TEMPLATES } from '../src/domain/templates/templates';

const all = [...new Set([...BASE_TEMPLATES, ...ALL_PRESETS, ...GUIDED_TEMPLATES])];

describe('descriptions of the ready-made workouts', () => {
  beforeEach(async () => { await db.delete(); await db.open(); await ensureSeeded(db); });

  it('every workout has exactly one, and no text is left over', () => {
    for (const d of all) expect([d.key, !!d.description !== !!DESCRIPTIONS[d.key]]).toEqual([d.key, true]);
    const keys = new Set(all.map((d) => d.key));
    expect(Object.keys(DESCRIPTIONS).filter((k) => !keys.has(k))).toEqual([]);
  });

  it('reach workouts that are here already, once, and change nothing else', async () => {
    await ensurePresetCircuits(db, 1_000);
    const id = (k: string) => `tpl_${k}`;
    const before = (await db.circuits.get(id('abs-01')))!;
    for (const k of ['abs-01', 'abs-02', 'full-01']) await db.circuits.update(id(k), { description: undefined });
    await db.circuits.update(id('full-02'), { description: 'My words' });
    const changed = (await db.circuits.get(id('abs-02')))!;
    await db.circuits.update(changed.id, { blocks: [{ ...changed.blocks[0], exercises: changed.blocks[0].exercises.slice(1) }] });
    await describePresets(db);
    expect(await db.circuits.get(id('abs-01'))).toEqual(before);
    expect((await db.circuits.get(id('abs-02')))!.description).toBeUndefined();
    expect((await db.circuits.get(id('full-02')))!.description).toBe('My words');
    await db.circuits.update(id('full-01'), { description: undefined });
    await describePresets(db);
    expect((await db.circuits.get(id('full-01')))!.description).toBeUndefined();
  });
});
