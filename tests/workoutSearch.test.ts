import { describe, expect, it } from 'vitest';
import { createCircuit } from '../src/domain/circuit/factory';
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
  folderName: (c) => (c.id === 'Morning' ? 'Ready-made' : undefined),
  journeyNames: (c) => (c.id === 'Legs day' ? ['Road to 50 Push-Ups'] : []),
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
  it('ignores case, accents and punctuation', () => expect(find('PÚSH-up')).toEqual(['Legs day', 'Squat builder', 'Morning']));
});
