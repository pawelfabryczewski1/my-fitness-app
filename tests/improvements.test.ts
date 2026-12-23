import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { categoriesRepo } from '../src/data/repositories';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { addOverrides, applyDefaultWork, createCircuitExercise } from '../src/domain/circuit/factory';
import { circuitFromTemplate, TEMPLATES } from '../src/domain/templates/templates';
import { MUSCLES } from '../src/domain/types';
import { categoryValue } from '../src/domain/categories';

// Type counts are minimums: each later list may tag more exercises with an earlier type.
describe('editable lists', () => {
  beforeEach(async () => { await db.delete(); await db.open(); await ensureSeeded(db); });

  it('seeds HIIT and every muscle as a list item', async () => {
    expect(await db.categories.where('key').equals('hiit').first()).toMatchObject({ group: 'type', label: 'HIIT' });
    expect(await db.categories.where('group').equals('muscle').count()).toBe(MUSCLES.length);
    expect(EXERCISE_SEEDS.find((e) => e.id === 'ex_burpee')!.categoryKeys).toContain('hiit');
    expect(EXERCISE_SEEDS.find((e) => e.id === 'ex_barbell-bench-press')!.categoryKeys).not.toContain('hiit');
  });

  it('adds, renames and removes only custom items', async () => {
    const c = (await categoriesRepo.add('muscle', 'Rotator cuff'))!;
    expect(categoryValue(c)).toBe('rotatorCuff');
    await categoriesRepo.rename(c.id, 'Rotator cuff muscles');
    expect((await db.categories.get(c.id))!.label).toBe('Rotator cuff muscles');
    await categoriesRepo.remove(c.id);
    expect((await db.categories.get(c.id))!.deletedAt).toBeTypeOf('number');
    await categoriesRepo.remove('cat_hiit');
    expect((await db.categories.get('cat_hiit'))!.deletedAt).toBeUndefined();
  });

  it('upgrades an old install (seed v1) without losing renamed items', async () => {
    await db.categories.update('cat_chest', { label: 'Pecs' });
    await db.categories.delete('cat_hiit');
    await db.settings.update('settings', { seedVersion: 1 });
    await ensureSeeded(db);
    expect((await db.categories.get('cat_chest'))!.label).toBe('Pecs');
    expect(await db.categories.where('key').equals('hiit').count()).toBe(1);
  });
});

describe('same time for all exercises', () => {
  it('sets every timed exercise and leaves reps alone; new ones are timed', () => {
    const c = circuitFromTemplate(TEMPLATES.find((x) => x.key === 'supersets') ?? TEMPLATES[0], (id) => EXERCISE_SEEDS.find((e) => e.id === id));
    const all = (x: typeof c) => x.blocks.flatMap((b) => b.exercises);
    const before = all(c);
    const after = applyDefaultWork(c, 45);
    expect(after.defaultWorkSec).toBe(45);
    all(after).forEach((x, i) => {
      if (x.mode === 'time') expect(x.durationSec).toBe(45);
      else expect(x).toEqual(before[i]);
    });
    const added = createCircuitExercise(EXERCISE_SEEDS.find((e) => e.id === 'ex_barbell-bench-press')!, addOverrides(after));
    expect(added).toMatchObject({ mode: 'time', durationSec: 45, reps: undefined });
    expect(applyDefaultWork(after, undefined).defaultWorkSec).toBeUndefined();
    expect(addOverrides({})).toEqual({});
  });
});

import { searchExercises, EMPTY_FILTERS } from '../src/domain/search/search';
describe('push-ups', () => {
  const all = EXERCISE_SEEDS.map((e) => ({ ...e, isFavorite: false, createdAt: 0, updatedAt: 0 }));
  it('has all 25 requested variations (+ 2 TRX push-ups) under #pushups', () => {
    const names = searchExercises(all, '#pushups', EMPTY_FILTERS, new Set()).map((e) => e.name);
    expect(names.length).toBeGreaterThanOrEqual(27);
    for (const n of ['Push-up', 'Archer Push-up', 'Hindu Push-up', 'Medicine Ball Push-up', 'Plyo Push-up', 'Pike Push-up']) expect(names).toContain(n);
    expect(searchExercises(all, '#push-ups', EMPTY_FILTERS, new Set()).length).toBeGreaterThanOrEqual(27);
  });
  it('finds variations by their common names', () => {
    expect(searchExercises(all, 'standard push-up', EMPTY_FILTERS, new Set())[0].id).toBe('ex_push-up');
    expect(searchExercises(all, 'plyometric push-up', EMPTY_FILTERS, new Set())[0].id).toBe('ex_plyo-push-up');
    expect(searchExercises(all, 'close-grip push-up', EMPTY_FILTERS, new Set())[0].id).toBe('ex_close-grip-push-up');
  });
});

describe('crunches', () => {
  const all = EXERCISE_SEEDS.map((e) => ({ ...e, isFavorite: false, createdAt: 0, updatedAt: 0 }));
  it('has all 20 requested variations under #crunches', () => {
    const r = searchExercises(all, '#crunches', EMPTY_FILTERS, new Set());
    expect(r).toHaveLength(20);
    expect(searchExercises(all, 'standard crunch', EMPTY_FILTERS, new Set())[0].id).toBe('ex_crunch');
    expect(all.find((e) => e.id === 'ex_stability-ball-crunch')!.equipmentKeys).toEqual(['stabilityBall']);
  });
});

describe('lunges, sit-ups, planks, holds', () => {
  const tagged = (k: string) => EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes(k));
  it('each list has its own type with the new and tagged exercises', () => {
    expect(tagged('lunges').length).toBeGreaterThanOrEqual(25); // + Dumbbell Lunge, Kettlebell Lateral Lunge, TRX Lunge
    expect(tagged('situps').length).toBeGreaterThanOrEqual(25);
    expect(tagged('planks').length).toBeGreaterThanOrEqual(26); // + TRX Plank, TRX Side Plank
    expect(tagged('holds').length).toBeGreaterThanOrEqual(46); // + Horse Stance, Crow Pose, isometric list, 2 band holds, 2 TRX planks
  });
  it('merged names are searchable as aliases', () => {
    const byId = new Map(EXERCISE_SEEDS.map((x) => [x.id, x]));
    expect(byId.get('ex_lateral-lunge')!.aliases).toContain('side lunges');
    expect(byId.get('ex_plank')!.aliases).toContain('standard forearm plank');
  });
});

describe('squats, jumps, cardio moves', () => {
  const tagged = (k: string) => EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes(k));
  it('each list has its own type', () => {
    expect(tagged('squats').length).toBeGreaterThanOrEqual(27); // + TRX Squat, TRX Pistol Squat
    expect(tagged('jumps').length).toBeGreaterThanOrEqual(23); // + TRX Squat Jump
    expect(tagged('cardioMoves').length).toBeGreaterThanOrEqual(62);
  });
  it('no exercise carries the same type twice', () => {
    for (const x of EXERCISE_SEEDS) expect(new Set(x.categoryKeys).size).toBe(x.categoryKeys.length);
  });
});

describe('abs list', () => {
  it('tags 49 exercises with the Abs type (Straight-Leg Raises = Lying Leg Raise)', () => {
    expect(EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes('abs')).length).toBeGreaterThanOrEqual(54); // + Dumbbell and Kettlebell Russian Twist, Side Bend; Dumbbell Woodchopper
  });
});

describe('cardio combos', () => {
  it('adds 28 new and tags 11 existing as Cardio moves', () => {
    const ids = new Set(EXERCISE_SEEDS.map((x) => x.id));
    expect(ids.has('ex_squat-to-jumping-jack')).toBe(true);
    expect(EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes('cardioMoves')).length).toBeGreaterThanOrEqual(62); // 24 earlier + 28 new + 10 newly tagged (knee-drive lunge was already one)
  });
});

describe('isometric list', () => {
  it('tags all 30 with Isometric and Holds', () => {
    const iso = EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes('isometric'));
    expect(iso.length).toBeGreaterThanOrEqual(32); // 30 + Banded Wall Sit, Banded Bear Plank Hold
    expect(iso.every((x) => x.categoryKeys.includes('holds'))).toBe(true);
  });
});

describe('explosive HIIT list', () => {
  it('57 distinct exercises carry Explosive HIIT (60 lines, 3 repeats)', () => {
    expect(EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes('explosiveHiit')).length).toBeGreaterThanOrEqual(57);
  });
});

describe('cardio transitions', () => {
  it('the 39 cardio combos carry the Cardio transitions type', () => {
    expect(EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes('transitions')).length).toBeGreaterThanOrEqual(39);
  });
});

describe('resistance band list', () => {
  it('60 lines give 59 band exercises (1 merged), 50 new; plus 2 older band moves tagged', () => {
    const band = EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes('bands'));
    expect(band.length).toBeGreaterThanOrEqual(61);
    expect(band.filter((x) => x.id.startsWith('ex_banded-') && x.id !== 'ex_banded-glute-bridge' && x.id !== 'ex_banded-lateral-walk').length).toBeGreaterThanOrEqual(50);
    const find = (q: string) => EXERCISE_SEEDS.find((x) => x.aliases.includes(q));
    expect(find('banded standing row')?.id).toBe('ex_banded-row');
    expect(find('banded chest press')?.id).toBe('ex_band-chest-press');
  });
});

describe('dumbbell list', () => {
  it('30 lines: 21 already existed and got tagged, 9 new', () => {
    const db = EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes('dumbbells'));
    expect(db.length).toBeGreaterThanOrEqual(30);
    expect(db.every((x) => x.equipmentKeys.includes('dumbbell'))).toBe(true);
    const find = (q: string) => EXERCISE_SEEDS.find((x) => x.aliases.includes(q));
    expect(find('dumbbell chest press')?.id).toBe('ex_dumbbell-bench-press');
    expect(find('dumbbell farmers walk')?.id).toBe('ex_farmer-carry');
  });
});

describe('kettlebell list', () => {
  it('30 lines: 12 already existed and got tagged, 18 new', () => {
    const kb = EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes('kettlebells'));
    expect(kb.length).toBeGreaterThanOrEqual(30);
    expect(kb.every((x) => x.equipmentKeys.includes('kettlebell'))).toBe(true);
    const find = (q: string) => EXERCISE_SEEDS.find((x) => x.aliases.includes(q));
    expect(find('kettlebell overhead press')?.id).toBe('ex_single-arm-kettlebell-press');
    expect(find('kettlebell farmers walk')?.id).toBe('ex_farmer-carry');
  });
});

describe('split preparation list', () => {
  it('30 lines: 15 already existed and got tagged, 15 new; static moves are cool-down, dynamic are warm-up', () => {
    const sp = EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes('splits'));
    expect(sp.length).toBeGreaterThanOrEqual(30);
    expect(sp.every((x) => x.categoryKeys.includes('mobility'))).toBe(true);
    const find = (q: string) => EXERCISE_SEEDS.find((x) => x.aliases.includes(q));
    expect(find('full split hold')?.id).toBe('ex_front-split-hold');
    expect(find('dynamic frog rock')?.id).toBe('ex_frog-stretch');
    expect(EXERCISE_SEEDS.find((x) => x.id === 'ex_dynamic-hamstring-kicks')?.categoryKeys).toContain('warmup');
  });
});

describe('stretch list', () => {
  it('69 lines give 59 stretches: 29 already existed and got tagged, 30 new', () => {
    const st = EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes('stretches'));
    expect(st.length).toBeGreaterThanOrEqual(59);
    const find = (q: string) => EXERCISE_SEEDS.find((x) => x.aliases.includes(q));
    expect(find('doorway stretch')?.id).toBe('ex_chest-stretch');
    expect(find('standing wall lat stretch')?.id).toBe('ex_wall-lat-stretch');
    expect(find('seated neck stretch')?.id).toBe('ex_neck-tilts');
  });
});

describe('TRX list', () => {
  it('21 lines: 5 already existed, 16 new; the 2 older TRX moves are tagged too', () => {
    const trx = EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes('trxMoves'));
    expect(trx.length).toBeGreaterThanOrEqual(23);
    expect(trx.every((x) => x.equipmentKeys.includes('trx'))).toBe(true);
  });
});

describe('big mixed list (seed v19)', () => {
  it('adds 73 exercises, the foam roller kit and the Gym ball / Foam rolling types', () => {
    const tagged = (k: string) => EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes(k));
    expect(tagged('foamRoll').length).toBeGreaterThanOrEqual(6);
    expect(tagged('foamRoll').every((x) => x.equipmentKeys.includes('foamRoller'))).toBe(true);
    expect(tagged('gymBall').every((x) => x.equipmentKeys.includes('stabilityBall'))).toBe(true);
    const find = (q: string) => EXERCISE_SEEDS.find((x) => x.aliases.includes(q));
    expect(find('dumbbell zootman curls')?.id).toBe('ex_dumbbell-zottman-curl');
    expect(find('glute band hip raises')?.id).toBe('ex_banded-glute-bridge');
    expect(EXERCISE_SEEDS.find((x) => x.id === 'ex_goblet-lunge')?.equipmentKeys).toEqual(['kettlebell', 'dumbbell']);
  });
});

describe('plyometric, fast feet and agility ladder lists (seed v20)', () => {
  it('fast feet and ladder types cover their lists; ladder drills need the ladder', () => {
    const tagged = (k: string) => EXERCISE_SEEDS.filter((x) => x.categoryKeys.includes(k));
    expect(tagged('fastFeet')).toHaveLength(29); // 25 lines, Quick Heel Flicks = Butt-Kick Runs = Butt Kicks + 5 from the reels (seed v26, v27)
    expect(tagged('ladder')).toHaveLength(27); // 25 + 2 from the reels (seed v27)
    expect(tagged('ladder').every((x) => x.equipmentKeys.includes('agilityLadder'))).toBe(true);
    const find = (q: string) => EXERCISE_SEEDS.find((x) => x.aliases.includes(q));
    expect(find('jumping lunges')?.id).toBe('ex_split-squat-jump');
    expect(find('medicine ball overhead slam')?.id).toBe('ex_medicine-ball-slam');
  });
});
