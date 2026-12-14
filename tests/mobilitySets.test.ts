import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { MOBILITY_SETS, MOBILITY_SET_ALIASES, MOBILITY_SET_EXISTING } from '../src/data/seed/exercises/mobilitySets';
import { MOBILITY_TEMPLATES } from '../src/domain/templates/mobility';
import { TEMPLATES, circuitFromTemplate } from '../src/domain/templates/templates';
import { EQUIPMENT_SEEDS, CATEGORY_SEEDS } from '../src/data/seed/taxonomy';

const byId = new Map(EXERCISE_SEEDS.map((e) => [e.id, e]));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/s\b/g, '').trim(); // plural-blind

describe('mobility sets (seed v21)', () => {
  it('adds the new exercises with valid ids, types and equipment', () => {
    expect(MOBILITY_SETS.length).toBe(109);
    const types = new Set(CATEGORY_SEEDS.map((c) => c.key));
    const eq = new Set(EQUIPMENT_SEEDS.map((x) => x.key));
    for (const e of MOBILITY_SETS) {
      for (const k of e.categoryKeys) expect(types.has(k), `${e.id} ${k}`).toBe(true);
      for (const k of e.equipmentKeys) expect(eq.has(k), `${e.id} ${k}`).toBe(true);
    }
    expect(new Set(EXERCISE_SEEDS.map((e) => e.id)).size).toBe(EXERCISE_SEEDS.length);
  });

  it('builds 14 workouts of 3 sets × 8 exercises, all found in the library', () => {
    expect(MOBILITY_TEMPLATES).toHaveLength(14);
    for (const t of MOBILITY_TEMPLATES) {
      expect(TEMPLATES).toContain(t);
      const c = circuitFromTemplate(t, (id) => byId.get(id));
      if (t.key.startsWith('mob-')) expect(c.blocks.map((b) => b.name)).toEqual(['Set 1', 'Set 2', 'Set 3']);
      else expect(c.blocks.map((b) => b.name).every((n, i) => n?.startsWith(`Set ${i + 1}:`))).toBe(true);
      expect(c.blocks).toHaveLength(t.blocks.length);
      for (const b of c.blocks) {
        expect(b.exercises, `${t.key} ${b.name}`).toHaveLength(8);
        expect(b.restBetweenExercisesSec).toBe(20);
      }
    }
  });

  it('times are 40 s, or 20 s per side for one-side moves', () => {
    for (const t of MOBILITY_TEMPLATES) {
      for (const b of circuitFromTemplate(t, (id) => byId.get(id)).blocks) {
        for (const x of b.exercises.filter((x) => x.mode === 'time')) expect(x.durationSec * (x.splitSides ? 2 : 1)).toBe(40);
      }
    }
  });

  it('aliases and tags point at real exercises', () => {
    for (const id of [...Object.keys(MOBILITY_SET_ALIASES), ...MOBILITY_SET_EXISTING]) expect(byId.has(id), id).toBe(true);
  });

  it('every line of the source list resolves to an exercise name or alias', () => {
    const names = new Map<string, string>();
    for (const e of EXERCISE_SEEDS) for (const n of [e.name, ...e.aliases]) names.set(norm(n), e.id);
    const lines = SOURCE.split('\n').map((l) => l.trim()).filter(Boolean);
    const missing = lines.filter((l) => !names.has(norm(l)) && !names.has(norm(l.replace(/\(.*?\)/g, ''))));
    expect(missing).toEqual([]);
  });
});

const SOURCE = readFileSync(new URL('./fixtures/mobilitySets.txt', import.meta.url), 'utf8');
