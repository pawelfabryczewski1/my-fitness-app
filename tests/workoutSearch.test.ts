import { describe, expect, it } from 'vitest';
import { createCircuit } from '../src/domain/circuit/factory';
import { sortWorkouts, type WorkoutSort } from '../src/domain/search/workoutSort';
import { searchWorkouts, type WorkoutSearchContext } from '../src/domain/search/workoutSearch';
import type { Circuit, Exercise } from '../src/domain/types';

const ex = (id: string, name: string, aliases: string[] = []) => ({ id, name, aliases }) as Exercise;
const EX = new Map([ex('sq', 'Goblet Squat', ['KB squat']), ex('pu', 'Push-up'), ex('rdl', 'Romanian Deadlift', ['RDL']), ex('sj', 'Squat Jump')].map((e) => [e.id, e]));
const wk = (name: string, ids: string[], tags: string[] = []): Circuit => {
  const c = createCircuit(name);
  return { ...c, id: name, tags, blocks: [{ ...c.blocks[0], exercises: ids.map((exerciseId, i) => ({ id: `${i}`, exerciseId, mode: 'time', splitSides: false })) }] };
};
const list = [wk('Legs day', ['sq', 'rdl'], ['Strength']), wk('Squat builder', ['pu']), wk('Morning', ['pu', 'sj'], ['Full body'])];
const ctx: WorkoutSearchContext = {
  exercise: (id) => EX.get(id),
  labels: (c) => (c.id === 'Morning' ? ['Ready-made', 'Kettlebell'] : c.id === 'Legs day' ? ['Road to 50 Push-Ups'] : []),
  bestFirst: true,
};
const find = (q: string) => searchWorkouts(list, q, ctx).map((h) => h.c.id);

describe('workout search', () => {
  it('returns everything, in order, for an empty query', () => expect(find('  ')).toEqual(['Legs day', 'Squat builder', 'Morning']));
  it('finds exercises inside workouts, name matches first, and says why', () => {
    const hits = searchWorkouts(list, 'squat', ctx);
    expect(hits.map((h) => [h.c.id, h.via])).toEqual([['Squat builder', []], ['Legs day', ['Goblet Squat']], ['Morning', ['Squat Jump']]]);
  });
  it('finds aliases, but names a real match first', () => {
    expect(find('rdl')).toEqual(['Legs day']);
    const both = [wk('Both', ['burpee', 'sj'])];
    const lookup = { ...ctx, exercise: (id: string) => (id === 'burpee' ? ex('burpee', 'Burpee', ['Push-up to Squat']) : EX.get(id)) };
    expect(searchWorkouts(both, 'squat', lookup)[0].via).toEqual(['Squat Jump']);
  });
  it('finds mistyped words only when nothing matches as typed', () => {
    expect(find('sqaut')).toEqual(find('squat'));
    expect(find('gobelt squat')).toEqual(['Legs day']);
    expect(find('romaniann')).toEqual(['Legs day']);
    expect(find('squat')).not.toContain('Morn');
    expect(find('zzzzzz')).toEqual([]);
    expect(find('swim')).toEqual([]);
    expect(find('rld')).toEqual([]); // too short to guess
  });
  it('finds tags, folders and journeys', () => {
    expect(find('full body')).toEqual(['Morning']);
    expect(find('ready')).toEqual(['Morning']);
    expect(find('road to 50')).toEqual(['Legs day']);
  });
  it('needs every word, and exercise words in one exercise', () => {
    expect(find('goblet squat')).toEqual(['Legs day']);
    expect(find('goblet jump')).toEqual([]);
    expect(find('strength squat')).toEqual(['Legs day']);
  });
  it('#tag looks at tags only', () => { expect(find('#strength')).toEqual(['Legs day']); expect(find('#squat')).toEqual([]); });
  it('finds descriptions, equipment and the middle of a word', () => {
    expect(find('kettle')).toEqual(['Morning']);
    expect(find('builde')).toEqual(['Squat builder']);
    expect(find('orning')).toEqual(['Morning']);
    expect(find('oblet')).toEqual(['Legs day']);
    expect(searchWorkouts([{ ...list[0], description: 'Good before a long run' }, list[1]], 'long run', ctx).map((h) => h.c.id)).toEqual(['Legs day']);
  });
  it('a short word inside another is noise when something starts with it', () => {
    const two = [wk('Throw day', []), wk('Row day', [])];
    expect(searchWorkouts(two, 'row', ctx).map((h) => h.c.id)).toEqual(['Row day']);
    expect(searchWorkouts(two.slice(0, 1), 'row', ctx).map((h) => h.c.id)).toEqual(['Throw day']);
  });
  it('keeps the chosen order when you ask for it', () => {
    expect(searchWorkouts(list, 'squat', { ...ctx, bestFirst: false }).map((h) => h.c.id)).toEqual(['Legs day', 'Squat builder', 'Morning']);
  });
  it('ignores case, accents and punctuation', () => expect(find('PÚSH-up')).toEqual(['Legs day', 'Squat builder', 'Morning']));
});

describe('sorting workouts', () => {
  const w = (id: string, updatedAt: number) => ({ id, name: id, updatedAt, createdAt: 10 - updatedAt, isFavorite: id === 'ABS-2' }) as Circuit;
  const all = [w('ABS-10', 3), w('ABS-2', 1), w('ABS-1', 2)];
  const sec: Record<string, number> = { 'ABS-10': 60, 'ABS-2': 300, 'ABS-1': 120 };
  const ids = (sort: WorkoutSort) => sortWorkouts(all, sort, { seconds: (id) => sec[id], lastDone: (id) => ({ 'ABS-2': 5, 'ABS-1': 9 })[id], timesDone: (id) => ({ 'ABS-2': 3, 'ABS-1': 1 })[id] ?? 0 }).map((c) => c.id);
  it('sorts each way and leaves the input alone', () => {
    expect(ids('changed')).toEqual(['ABS-10', 'ABS-1', 'ABS-2']);
    expect(ids('done')).toEqual(['ABS-1', 'ABS-2', 'ABS-10']);
    expect(ids('name')).toEqual(['ABS-1', 'ABS-2', 'ABS-10']);
    expect(ids('shortest')).toEqual(['ABS-10', 'ABS-1', 'ABS-2']);
    expect(ids('longest')).toEqual(['ABS-2', 'ABS-1', 'ABS-10']);
    expect(ids('nameDesc')).toEqual(['ABS-10', 'ABS-2', 'ABS-1']);
    expect(ids('created')).toEqual(['ABS-2', 'ABS-1', 'ABS-10']);
    expect(ids('mostDone')).toEqual(['ABS-2', 'ABS-1', 'ABS-10']);
    expect(ids('favorites')).toEqual(['ABS-2', 'ABS-10', 'ABS-1']);
    expect(all[0].id).toBe('ABS-10');
  });
});
