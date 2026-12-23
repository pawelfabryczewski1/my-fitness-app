import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { CATEGORY_COLORS_KEY, JOURNEY_UPDATES, ROAD_JOURNEYS } from '../src/domain/journey/roads';
import { TEMPLATES } from '../src/domain/templates/templates';
import { MOBILITY_TEMPLATES } from '../src/domain/templates/mobility';

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureSeeded(db);
});

const keysOf = async (journeyKey: string) => {
  const j = (await db.journeys.toArray()).find((x) => x.templateKey === journeyKey)!;
  const circuits = await db.circuits.toArray();
  return j.workoutIds.map((id) => circuits.find((c) => c.id === id)!.templateKey);
};

describe('journeys for the set workouts (D73)', () => {
  it('every new set workout is in at least one journey, and every journey workout exists', () => {
    const used = new Set(ROAD_JOURNEYS.flatMap((j) => j.workouts.map((w) => w.templateKey)));
    for (const t of MOBILITY_TEMPLATES) expect(used.has(t.key), t.key).toBe(true);
    for (const k of used) expect(TEMPLATES.some((t) => t.key === k), k).toBe(true);
  });

  it('a fresh install gets the full journeys without duplicates', async () => {
    await ensurePresetCircuits(db);
    expect(await keysOf('road-splits')).toEqual(['splits-01', 'splits-02', 'mob-straddle-adv', 'mob-hamstring-adv']);
    expect(await keysOf('road-total-body-strength')).toHaveLength(4);
    expect((await db.settings.get('settings'))!.journeyUpdatesDone).toEqual([CATEGORY_COLORS_KEY, ...JOURNEY_UPDATES.map((u) => u.key)]);
  });

  it('an older install gets the new workouts added to its existing journeys, once', async () => {
    // Simulate the previous version: old workouts and journeys only.
    await ensurePresetCircuits(db);
    const newKeys = new Set(MOBILITY_TEMPLATES.map((t) => t.key));
    const newIds = new Set((await db.circuits.toArray()).filter((c) => newKeys.has(c.templateKey!)).map((c) => c.id));
    await db.circuits.bulkDelete([...newIds]);
    for (const j of await db.journeys.toArray()) {
      if (['road-open-adductors', 'road-total-body-strength', 'road-moving-freely'].includes(j.templateKey!)) await db.journeys.delete(j.id);
      else await db.journeys.update(j.id, { workoutIds: j.workoutIds.filter((id) => !newIds.has(id)) });
    }
    const s = (await db.settings.get('settings'))!;
    await db.settings.put({ ...s, presetsAdded: s.presetsAdded!.filter((k) => !newKeys.has(k)),
      journeysAdded: s.journeysAdded!.filter((k) => !['road-open-adductors', 'road-total-body-strength', 'road-moving-freely'].includes(k)), journeyUpdatesDone: [] });
    expect(await keysOf('road-six-pack')).toEqual(['abs-01', 'abs-02', 'sixpack-01', 'cardio-01']);

    await ensurePresetCircuits(db);
    expect(await keysOf('road-six-pack')).toEqual(['abs-01', 'abs-02', 'sixpack-01', 'cardio-01', 'set-core-abs']);
    expect(await keysOf('road-advanced-hip-mobility')).toEqual(['hipmob-01', 'hipmob-02', 'hips-02', 'mob-hip-external-rotation', 'mob-hip-glute-adv']);
    expect(await keysOf('road-moving-freely')).toEqual(['set-full-body-mobility', 'mob-hamstring']);

    // Removing one again is respected.
    const six = (await db.journeys.toArray()).find((x) => x.templateKey === 'road-six-pack')!;
    await db.journeys.update(six.id, { workoutIds: six.workoutIds.slice(0, 4) });
    await ensurePresetCircuits(db);
    expect(await keysOf('road-six-pack')).toHaveLength(4);
  });
});
