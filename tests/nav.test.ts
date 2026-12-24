import { describe, expect, it } from 'vitest';
import { DEFAULT_ROLE_PERMISSIONS, type Permission } from '../src/access/permissions';
import { pillarOf, screenTitle, sectionRoot, visiblePillars } from '../src/app/nav';
import { quickStart } from '../src/domain/history/stats';
import { createJourney, nextInJourney } from '../src/domain/journey/journey';
import { createCircuit } from '../src/domain/circuit/factory';
import type { Circuit, WorkoutSession } from '../src/domain/types';

const as = (role: string) => visiblePillars((p: Permission) => DEFAULT_ROLE_PERMISSIONS[role].includes(p));

describe('main navigation', () => {
  it('has four tabs that still reach every earlier screen', () => {
    const user = as('user');
    expect(user.map((p) => p.key)).toEqual(['today', 'train', 'progress', 'coach']);
    expect(user.flatMap((p) => p.sections.map((s) => s.to)).sort()).toEqual(['/balance', '/calendar', '/challenges', '/coach', '/history', '/journeys', '/library', '/muscles', '/stats', '/today', '/workouts']);
  });
  it('leaves out screens a viewer may not open', () => {
    expect(as('viewer').map((p) => [p.key, p.sections.map((s) => s.to)])).toEqual([['train', ['/workouts', '/library', '/muscles']], ['progress', ['/journeys']]]);
  });
  it('highlights the right tab on detail screens', () => {
    expect(pillarOf('/circuits/x/play')).toBe('train');
    expect(pillarOf('/library/ex_1')).toBe('train');
    expect(pillarOf('/history/1')).toBe('progress');
    expect(pillarOf('/settings')).toBeUndefined();
  });
  it('names every screen for the browser tab and screen readers', () => {
    expect(['/today', '/circuits/x/play', '/library/ex_1', '/history/1', '/admin/users', '/x'].map(screenTitle)).toEqual(['Today', 'Workouts', 'Exercises', 'History', 'Settings', 'Today']);
  });
  it('shows the section bar on main screens only', () => {
    expect(sectionRoot('/calendar', as('user'))?.key).toBe('progress');
    expect(sectionRoot('/calendar/', as('user'))?.key).toBe('progress');
    expect(sectionRoot('/journeys/1', as('user'))).toBeUndefined();
  });
});

const NOW = new Date(2026, 11, 23, 12).getTime(); // Wednesday
const DAY = 86_400_000;
const session = (circuitId: string, at: number, journeyId?: string) =>
  ({ id: `${circuitId}-${at}`, circuitId, journeyId, startedAt: at, endedAt: at, activeDurationMs: 0, sets: [] }) as unknown as WorkoutSession;

describe('next workout in a journey', () => {
  const j = createJourney({ id: 'j', workoutIds: ['a', 'b', 'c'], perWeek: { a: 2, b: 1, c: 0 } }, NOW);
  const live = new Set(['a', 'b', 'c']);
  it('follows the journey order and the sessions per week', () => {
    expect(nextInJourney(j, [], live, NOW)).toBe('a');
    expect(nextInJourney(j, [session('a', NOW - DAY, 'j')], live, NOW)).toBe('a');
    expect(nextInJourney(j, [session('a', NOW - DAY, 'j'), session('a', NOW - 2 * DAY, 'j')], live, NOW)).toBe('b');
  });
  it('is empty once the week is done, and never offers a 0x workout', () => {
    expect(nextInJourney(j, [session('a', NOW, 'j'), session('a', NOW - DAY, 'j'), session('b', NOW, 'j')], live, NOW)).toBeUndefined();
  });
  it('ignores last week, other journeys and deleted workouts', () => {
    const old = [session('a', NOW - 4 * DAY, 'j'), session('a', NOW, 'other'), session('a', NOW)];
    expect(nextInJourney(j, old, live, NOW)).toBe('a');
    expect(nextInJourney(j, [], new Set(['b']), NOW)).toBe('b');
  });
});

describe('quick start', () => {
  const c = (id: string, patch: Partial<Circuit> = {}): Circuit => {
    const base = createCircuit(id);
    return { ...base, id, blocks: [{ ...base.blocks[0], exercises: [{ id: 'x', exerciseId: 'e', mode: 'time', splitSides: false }] }], ...patch };
  };
  it('lists recent workouts first, then favourites, once each', () => {
    const list = [c('a', { isFavorite: true }), c('b'), c('d', { isFavorite: true })];
    expect(quickStart(list, [session('b', NOW - DAY), session('a', NOW), session('b', NOW - 2 * DAY)]).map((x) => x.id)).toEqual(['a', 'b', 'd']);
  });
  it('skips drafts, empty and deleted workouts', () => {
    const list = [c('a', { isDraft: true, isFavorite: true }), c('b', { blocks: [], isFavorite: true }), c('d', { deletedAt: 1, isFavorite: true })];
    expect(quickStart(list, [session('gone', NOW)])).toEqual([]);
  });
});
