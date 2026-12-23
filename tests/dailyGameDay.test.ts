import { describe, expect, it } from 'vitest';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { summarizeCircuit } from '../src/domain/summary/summary';
import { DAILY_GAME_DAY_TEMPLATES } from '../src/domain/templates/dailyGameDay';
import { circuitFromTemplate, type TemplateDef } from '../src/domain/templates/templates';

const byId = new Map(EXERCISE_SEEDS.map((e) => [e.id, e]));
const ids = (t: TemplateDef) => t.blocks.flatMap((b) => b.items.map((i) => i.id));

describe('Daily & Game Day workouts (D150)', () => {
  it('use library exercises, none twice in one workout', () => {
    expect(DAILY_GAME_DAY_TEMPLATES).toHaveLength(14);
    for (const t of DAILY_GAME_DAY_TEMPLATES) {
      expect(ids(t).filter((id) => !byId.has(id)), t.name).toEqual([]);
      expect(new Set(ids(t)).size, t.name).toBe(ids(t).length);
    }
  });

  it('share only marching and the build-up run between workouts', () => {
    const all = DAILY_GAME_DAY_TEMPLATES.flatMap(ids);
    expect([...new Set(all.filter((id, i) => all.indexOf(id) !== i))].sort()).toEqual(['ex_build-up-run', 'ex_marching-in-place']);
  });

  it('take as long as their summary says, as the card shows it', () => {
    for (const t of DAILY_GAME_DAY_TEMPLATES) {
      const said = Number(/(\d+) minutes$/.exec(t.summary)?.[1]);
      const s = summarizeCircuit(circuitFromTemplate(t, (id) => byId.get(id)), (id) => byId.get(id));
      expect(Math.floor(s.totalSec / 60), `${t.name}: ${s.totalSec} s`).toBe(said); // the card rounds down
    }
  });

  it('need no equipment, except a ball for the goalkeeper', () => {
    for (const t of DAILY_GAME_DAY_TEMPLATES) {
      const kit = new Set(ids(t).flatMap((id) => byId.get(id)!.equipmentKeys).filter((k) => k !== 'bodyweight'));
      expect([...kit], t.name).toEqual(t.key === 'dg-keeper' ? ['ball'] : []);
    }
  });
});
