import { beforeEach, describe, expect, it, vi } from 'vitest';
import { allCollections, inCollection, isShown, journeysFor, moveCollection } from '../src/domain/discovery/collections';
import type { WorkoutFacets } from '../src/domain/search/workoutFilters';
import type { Circuit, Folder, Journey } from '../src/domain/types';
import { BUILTIN_EXERCISE_MEDIA } from '../src/data/seed/exerciseMedia';
import { SHIPPED_JOURNEYS } from '../src/domain/journey/engine/definitions';
import { discoverEn } from '../src/i18n/discover.en';

const w = (id: string, isDraft = false) => ({ id, name: id, isDraft }) as Circuit;
const f = (p: Partial<WorkoutFacets>) => ({ types: [], muscles: [], equipment: ['dumbbell'], seconds: 1500, ...p }) as unknown as WorkoutFacets;
const folders = [{ id: 'f1', name: 'Mine' }] as Folder[];
const get = (key: string) => allCollections(folders, undefined).find((c) => c.key === key)!;

describe('collections', () => {
  it('counts only workouts that can be done, and one workout can be in several', () => {
    const list = [w('a'), w('b', true), w('c')];
    const facets = new Map([['a', f({ types: ['strength'], muscles: ['abs'] })], ['b', f({ types: ['strength'] })], ['c', f({ types: ['strength'], seconds: 0 })]]);
    expect(inCollection(get('strength'), list, facets).map((x) => x.id)).toEqual(['a']);
    expect(inCollection(get('core'), list, facets).map((x) => x.id)).toEqual(['a']);
    expect(inCollection(get('cardio'), list, facets)).toEqual([]);
  });
  it('every built-in card has words, a real picture and existing journeys', () => {
    for (const c of allCollections([], undefined)) {
      expect(discoverEn.names[c.key], c.key).toBeTruthy();
      expect(discoverEn.texts[c.key], c.key).toBeTruthy();
      expect(BUILTIN_EXERCISE_MEDIA[c.cover!]?.illustration, c.key).toBeTruthy();
      for (const d of c.defs ?? []) expect(SHIPPED_JOURNEYS.some((x) => x.id === d), d).toBe(true);
    }
  });
  it('folders wait until they are added; the others show until hidden', () => {
    expect(isShown(get('folder:f1'), undefined)).toBe(false);
    expect(isShown(get('folder:f1'), { added: ['folder:f1'] })).toBe(true);
    expect(isShown(get('core'), undefined)).toBe(true);
    expect(isShown(get('core'), { hidden: ['core'] })).toBe(false);
  });
  it('moves a card past its neighbour and keeps the rest', () => {
    const all = allCollections([], undefined);
    const browse = all.filter((c) => c.kind === 'browse' && c.key !== 'mobility'); // mobility has no workouts, so it isn't in the list
    const order = moveCollection(all, 'core', -1, browse);
    const next = allCollections([], { order });
    expect(next.slice(0, 3).map((c) => c.key)).toEqual(['core', 'mobility', 'strength']);
    expect(next).toHaveLength(all.length);
    expect(moveCollection(all, 'strength', -1, browse)).toEqual(all.map((c) => c.key));
  });
  it('offers journeys with the same aim, not twice when one is running', () => {
    const j = (p: Partial<Journey>) => ({ id: 'j', status: 'active', workoutIds: [], ...p }) as Journey;
    const mostly = j({ id: 'mostly', status: 'paused', workoutIds: ['a', 'x'] });
    const other = j({ id: 'other', workoutIds: ['x', 'y', 'a'] });
    const running = j({ id: 'run', defId: 'def_advanced-core' });
    const r = journeysFor(get('core'), [w('a')], [mostly, other, running], SHIPPED_JOURNEYS);
    expect(r.mine.map((x) => x.id)).toEqual(['run', 'mostly']);
    expect(r.offered).toEqual([]);
    expect(journeysFor(get('core'), [], [], SHIPPED_JOURNEYS).offered.map((d) => d.id)).toEqual(['def_advanced-core']);
  });
});

describe('comparing the two pages', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear(); vi.resetModules();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
  });
  it('one visit until you leave for another part; starts count for the page you came through', async () => {
    const m = await import('../src/state/pageCompare');
    const go = (path: string, page?: 'classic' | 'cards') => { if (page) m.noteWorkoutsPage(page); m.notePath(path); };
    m.noteStart(); // from Today: not counted
    go('/workouts', 'cards'); go('/workouts/c/core', 'cards'); go('/circuits/1'); go('/workouts', 'cards'); go('/circuits/1/play'); m.noteStart();
    go('/today'); go('/circuits/1/play'); m.noteStart();
    go('/workouts', 'classic');
    expect(m.usePageCompare.getState().counts).toEqual({ cards: { visits: 1, starts: 1 }, classic: { visits: 1, starts: 0 } });
    expect(JSON.parse(store.get('workouts-compare')!).cards.starts).toBe(1);
    m.resetCompare();
    expect(m.usePageCompare.getState().counts.cards.visits).toBe(0);
  });
});
