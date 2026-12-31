import { describe, expect, it } from 'vitest';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { createBlock, createCircuit } from '../src/domain/circuit/factory';
import { createJourney } from '../src/domain/journey/journey';
import { categoryOptions, doneByWorkout, filterCount, matchesWorkout, muscleOptions, NO_FILTERS, workoutFacets, type FacetContext, type WorkoutFilters } from '../src/domain/search/workoutFilters';
import { isLowImpact } from '../src/domain/coach/safety';
import { fitsMinutes, summarizeCircuit } from '../src/domain/summary/summary';
import { TEMPLATES, circuitFromTemplate } from '../src/domain/templates/templates';
import type { Category, Circuit, Exercise, Folder, WorkoutSession } from '../src/domain/types';

const exMap = new Map<string, Exercise>(EXERCISE_SEEDS.map((s) => [s.id, { ...s, createdAt: 0, updatedAt: 0, isFavorite: false }]));
const all = TEMPLATES.map((d) => ({ ...circuitFromTemplate(d, (id) => exMap.get(id)), id: d.key, templateKey: d.key }));
const byName = (n: string) => all.find((c) => c.name === n)!;
const base: FacetContext = { exMap, categories: [], folders: [], journeys: [], done: new Map() };
const facets = (c: Circuit, ctx: Partial<FacetContext> = {}) => workoutFacets(c, summarizeCircuit(c, (id) => exMap.get(id)), { ...base, ...ctx });
const names = (f: Partial<WorkoutFilters>, ctx: Partial<FacetContext> = {}) => all.filter((c) => matchesWorkout(facets(c, ctx), { ...NO_FILTERS, ...f }, fitsMinutes)).map((c) => c.name);

describe('workout filters', () => {
  it('no filters show everything', () => expect(names({})).toHaveLength(all.length));
  it('every group narrows it down further: intermediate, up to 20 min, mobility, no equipment', () => {
    const f = { levels: ['intermediate'], maxMinutes: 20, categories: ['mobility'], equipment: ['none'] };
    const hits = names(f);
    const each = [names({ levels: f.levels }), names({ maxMinutes: 20 }), names({ categories: f.categories }), names({ equipment: f.equipment })];
    expect(hits).toEqual(all.map((c) => c.name).filter((n) => each.every((l) => l.includes(n))));
    for (const l of each) expect(l.length).toBeGreaterThan(0);
  });
  it('within a group any choice will do', () => {
    const [a, b] = [names({ levels: ['beginner'] }), names({ levels: ['advanced'] })];
    expect(names({ levels: ['beginner', 'advanced'] })).toHaveLength(a.length + b.length);
  });
  it('each workout has exactly one length; ten minutes sharp belongs to 10–15', () => {
    for (const c of all) expect(facets(c).durations).toHaveLength(1);
    const c = byName('ABS-01');
    const at = (totalSec: number) => workoutFacets(c, { ...summarizeCircuit(c, (id) => exMap.get(id)), totalSec }, base).durations;
    expect([at(299), at(300), at(600), at(3599), at(3600)]).toEqual([['0-5'], ['5-10'], ['10-15'], ['45-60'], ['60+']]);
  });
  it('knows what a workout is from its exercises, and from its tags', () => {
    expect(names({ categories: ['abs'] })).toEqual(expect.arrayContaining(['ABS-01', 'ABS-02', 'PLANK-01']));
    expect(names({ categories: ['bands'] })).toContain('Banded Full Body');
    expect(names({ categories: ['plyometrics'] })).toContain('POWER-01');
    expect(names({ categories: ['balance'] })).toEqual(['CONTROL-01', 'CONTROL-02', 'Goal Kick 5: Stability & Single-leg']);
    expect(names({ types: ['speed'] })).toEqual(expect.arrayContaining(['FEET-01', 'AGILITY-01']));
    expect(names({ muscles: ['fullBody'] })).toEqual(expect.arrayContaining(['FULL-01', 'Kettlebell Power & Conditioning']));
    expect(names({ muscles: ['hamstrings'] })).toContain('Hamstring Mobility');
    expect(names({ muscles: ['chest'] })).not.toContain('ABS-01');
  });
  it('offers your own tags and categories once, and finds by them', () => {
    const mine: Circuit = { ...byName('ABS-01'), tags: ['abs', 'Holiday'] };
    const custom = [{ id: 'x', group: 'type', key: 'boxing', label: 'Boxing', isCustom: true, sortOrder: 1, createdAt: 0, updatedAt: 0 }] as Category[];
    const labels = categoryOptions([mine, { ...mine, tags: ['holiday'] }], custom).map((o) => o.label);
    expect(labels.filter((l) => /abs|holiday/i.test(l))).toEqual(['Abs', 'Holiday']);
    expect(labels).toContain('Boxing');
    expect(facets(mine).categories).toContain('tag:holiday');
    const punch = { ...[...exMap.values()][0], id: 'p', categoryKeys: ['boxing'] };
    const box = { ...createCircuit('B'), blocks: [createBlock('main', { exercises: [{ id: '1', exerciseId: 'p', mode: 'time', durationSec: 30, splitSides: false }] })] };
    expect(workoutFacets(box, summarizeCircuit(box, () => punch), { ...base, exMap: new Map([['p', punch]]), categories: custom }).categories).toContain('boxing');
    expect(muscleOptions([]).map((o) => o.label)).toContain('Hips');
  });
  it('journeys: any of the chosen ones, plus No journey', () => {
    const [a, b, c] = all;
    const journeys = [createJourney({ id: 'j1', workoutIds: [a.id, b.id] }), createJourney({ id: 'j2', workoutIds: [b.id, c.id] })];
    expect(names({ journeys: ['j2'] }, { journeys })).toEqual([b.name, c.name]);
    expect(names({ journeys: ['none'] }, { journeys })).toHaveLength(all.length - 3);
    expect(names({ journeys: ['none', 'j1'] }, { journeys })).toHaveLength(all.length - 1);
  });
  it('folder: one that no longer exists counts as no folder', () => {
    const f = { id: 'f', name: 'F' } as Folder;
    const c = { ...all[0], folderId: 'f' };
    expect(facets(c, { folders: [f] }).folderId).toBe('f');
    expect(matchesWorkout(facets(c), { ...NO_FILTERS, folderId: 'none' }, fitsMinutes)).toBe(true);
  });
  it('completion: ending early is not completing', () => {
    const s = (circuitId: string, startedAt: number, endedEarly = false) => ({ circuitId, startedAt, endedEarly }) as WorkoutSession;
    const done = doneByWorkout([s(all[0].id, 5), s(all[0].id, 9), s(all[0].id, 12, true), s(all[1].id, 7, true)]);
    expect(facets(all[0], { done })).toMatchObject({ done: ['completed'], timesDone: 2, lastDone: 9 });
    expect(names({ done: ['stopped'] }, { done })).toEqual([all[1].name]);
    expect(names({ done: ['never'] }, { done })).toHaveLength(all.length - 2);
  });
  it('an empty workout matches no length, level or equipment', () => {
    expect(facets(createCircuit('New'))).toMatchObject({ durations: [], levels: [], equipment: [], categories: [], types: [], muscles: [] });
  });
  it('equipment at hand: only workouts that need nothing else', () => {
    const needs = (n: string) => facets(byName(n)).equipment;
    for (const n of names({ have: [] })) expect(needs(n), n).toEqual(['none']);
    expect(names({ have: [] })).toEqual(names({ equipment: ['none'] }));
    const gym = names({ have: ['barbell', 'dumbbell', 'bench'] });
    expect(gym).toContain('Straight sets'); // the plates come with the barbell
    expect(gym).toEqual(expect.arrayContaining(names({ have: [] })));
    expect(gym).not.toContain('Kettlebell Power & Conditioning');
    expect(names({ have: ['dumbbell'] })).not.toContain('Straight sets');
  });
  it('low impact: no jumping, running or quick feet anywhere, warm-up included', () => {
    const low = names({ lowImpact: true });
    expect(low).toEqual(expect.arrayContaining(['HIPS-01', 'PLANK-01']));
    for (const n of ['HIIT 40/20', 'POWER-01', 'FEET-01', 'AGILITY-01', 'Classic circuit']) expect(low, n).not.toContain(n);
    const e = (n: string) => [...exMap.values()].find((x) => x.name === n)!;
    for (const n of ['Jumping Jack', 'Fast Feet', 'Ladder Hopscotch', 'Squat Thrust', 'Sprawl']) expect(isLowImpact(e(n)), n).toBe(false);
    for (const n of ['Step Jack', 'Easy Walk', 'Reclined Bound Angle Pose', 'Step-back Squat Thrust', 'Marching in Place', 'Bodyweight Squat', 'Slow Mountain Climber']) expect(isLowImpact(e(n)), n).toBe(true);
    expect(names({ lowImpact: false })).toHaveLength(all.length);
    expect(matchesWorkout(facets(createCircuit('New')), { ...NO_FILTERS, lowImpact: true }, fitsMinutes)).toBe(false);
  });
  it('counts what is picked', () => {
    expect(filterCount({ ...NO_FILTERS, levels: ['beginner', 'advanced'], maxMinutes: 20, favoritesOnly: true })).toBe(4);
    expect(filterCount({ ...NO_FILTERS, have: [], lowImpact: true })).toBe(2);
  });
});
