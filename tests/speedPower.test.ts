import { describe, expect, it } from 'vitest';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { SPEED_POWER_TEMPLATES } from '../src/domain/templates/speedPower';
import { TEMPLATES } from '../src/domain/templates/templates';

const main = (t: (typeof TEMPLATES)[number]) => t.blocks.filter((b) => b.kind !== 'warmup' && b.kind !== 'cooldown').flatMap((b) => b.items.map((i) => i.id));

describe('Speed & Power workouts (D140)', () => {
  it('have 10 different main exercises each, all in the library', () => {
    const ids = new Set(EXERCISE_SEEDS.map((e) => e.id));
    for (const t of SPEED_POWER_TEMPLATES) {
      const m = main(t);
      expect(m, t.name).toHaveLength(10);
      expect(new Set(m).size, t.name).toBe(10);
      for (const i of t.blocks.flatMap((b) => b.items)) expect(ids.has(i.id), i.id).toBe(true);
    }
  });

  it('never use a main exercise in two of the workouts', () => {
    const all = SPEED_POWER_TEMPLATES.flatMap(main);
    expect(all.filter((id, i) => all.indexOf(id) !== i)).toEqual([]);
  });

  it('are not near-copies of another ready-made workout', () => {
    for (const t of SPEED_POWER_TEMPLATES) {
      const m = new Set(main(t));
      for (const o of TEMPLATES.filter((x) => !SPEED_POWER_TEMPLATES.includes(x))) {
        const shared = [...new Set(main(o))].filter((id) => m.has(id));
        expect(shared.length, `${t.name} / ${o.name}: ${shared.join(', ')}`).toBeLessThanOrEqual(4);
      }
    }
  });
});
