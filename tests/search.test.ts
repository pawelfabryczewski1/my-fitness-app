import { describe, expect, it } from 'vitest';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { EQUIPMENT_SEEDS } from '../src/data/seed/taxonomy';
import { EMPTY_FILTERS, matchesFilters, searchExercises } from '../src/domain/search/search';
import type { Exercise } from '../src/domain/types';

const all: Exercise[] = EXERCISE_SEEDS.map((s) => ({ ...s, isFavorite: false, createdAt: 0, updatedAt: 0 }));
const everything = new Set(EQUIPMENT_SEEDS.map((e) => e.key));
const names = (q: string, f = EMPTY_FILTERS, eq = everything) => searchExercises(all, q, f, eq).map((e) => e.name);

describe('searchExercises', () => {
  it('returns everything sorted by name for an empty query', () => {
    const r = names('');
    expect(r.length).toBe(all.length);
    expect([...r].sort((a, b) => a.localeCompare(b))).toEqual(r);
  });

  it('finds by alias', () => {
    expect(names('rdl')[0]).toBe('Barbell Romanian Deadlift');
    expect(names('kb swing')[0]).toBe('Kettlebell Swing');
    expect(names('ohp')[0]).toBe('Barbell Overhead Press');
  });

  it('tolerates typos', () => {
    expect(names('bulgarain split squat')).toContain('Bulgarian Split Squat');
    expect(names('burpe')).toContain('Burpee');
  });

  it('ranks prefix matches before fuzzy ones', () => {
    expect(names('push')[0]).toMatch(/^Push-up/);
  });
});

describe('filters', () => {
  it('ANDs groups and ORs values', () => {
    const r = searchExercises(all, '', { ...EMPTY_FILTERS, regions: ['glutes'], equipment: ['kettlebell'] }, everything);
    expect(r.length).toBeGreaterThan(0);
    for (const ex of r) {
      expect(ex.categoryKeys).toContain('glutes');
      expect(ex.equipmentKeys).toContain('kettlebell');
    }
  });

  it('hides exercises needing unavailable equipment when "only what I have" is on', () => {
    const noTrx = new Set([...everything].filter((k) => k !== 'trx'));
    const r = searchExercises(all, '', { ...EMPTY_FILTERS, onlyAvailable: true }, noTrx);
    expect(r.some((e) => e.equipmentKeys.includes('trx'))).toBe(false);
    expect(r.length).toBeLessThan(all.length);
  });

  it('respects favourites and soft deletes', () => {
    const fav = { ...all[0], isFavorite: true };
    expect(matchesFilters(fav, { ...EMPTY_FILTERS, favoritesOnly: true }, everything)).toBe(true);
    expect(matchesFilters(all[1], { ...EMPTY_FILTERS, favoritesOnly: true }, everything)).toBe(false);
    expect(matchesFilters({ ...all[0], deletedAt: 1 }, EMPTY_FILTERS, everything)).toBe(false);
  });
});

describe('short abbreviations', () => {
  it('do not pull in unrelated fuzzy matches', () => {
    expect(names('rdl')).toEqual(['Barbell Romanian Deadlift', 'Single-leg RDL Hop', 'Banded Single-leg RDL to Lateral Pull', 'Deficit Single-leg Romanian Deadlift', 'Dumbbell Romanian Deadlift', 'High Knees to Single-leg RDL', 'Kettlebell Single-leg Deadlift', 'Single-leg RDL to Lateral Step', 'Single-leg Romanian Deadlift']);
  });
});
