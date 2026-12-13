import { describe, expect, it } from 'vitest';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { createBlock, createCircuit, createCircuitExercise } from '../src/domain/circuit/factory';
import { TEMPLATES, circuitFromTemplate } from '../src/domain/templates/templates';
import { estimateBlock } from '../src/domain/summary/summary';
import { SIDE_SWITCH_SEC, buildTimeline } from '../src/domain/timeline/buildTimeline';
import type { Circuit, Exercise } from '../src/domain/types';

const all = new Map<string, Exercise>(EXERCISE_SEEDS.map((s) => [s.id, { ...s, isFavorite: false, createdAt: 0, updatedAt: 0 }]));
const ex = (id: string) => all.get(`ex_${id}`)!;
const kinds = (c: Circuit) => buildTimeline(c).phases.map((p) => `${p.kind}${p.side && p.side !== 'both' ? ':' + p.side : ''}${p.durationMs === null ? '(reps)' : '/' + p.durationMs / 1000}`);

describe('buildTimeline', () => {
  it('lays out rounds, rests and round rests', () => {
    const c = createCircuit();
    c.getReadySec = 10;
    c.blocks = [createBlock('main', { rounds: 2, restBetweenExercisesSec: 15, restBetweenRoundsSec: 60,
      exercises: [createCircuitExercise(ex('push-up'), { mode: 'time', durationSec: 40 }), createCircuitExercise(ex('plank'), { durationSec: 30 })] })];
    expect(kinds(c)).toEqual(['getReady/10', 'work/40', 'rest/15', 'work/30', 'roundRest/60', 'work/40', 'rest/15', 'work/30']);
  });

  it('splits unilateral exercises into left and right with a side switch', () => {
    const c = createCircuit();
    c.getReadySec = 0;
    c.blocks = [createBlock('main', { rounds: 1, exercises: [createCircuitExercise(ex('bulgarian-split-squat'))] })];
    expect(kinds(c)).toEqual(['work:left(reps)', `sideSwitch:right/${SIDE_SWITCH_SEC}`, 'work:right(reps)']);
  });

  it('leaves out zero-second rests and empty blocks, adds block rests', () => {
    const c = createCircuit();
    c.getReadySec = 0;
    c.restBetweenBlocksSec = 90;
    c.blocks = [
      createBlock('warmup', { exercises: [createCircuitExercise(ex('jumping-jack'), { durationSec: 30 })] }),
      createBlock('main', { exercises: [] }),
      createBlock('main', { rounds: 1, restBetweenExercisesSec: 0, exercises: [createCircuitExercise(ex('burpee'), { durationSec: 20 }), createCircuitExercise(ex('plank'), { durationSec: 20 })] }),
    ];
    expect(kinds(c)).toEqual(['work/30', 'blockRest/90', 'work/20', 'work/20']);
  });

  it('builds EMOM minutes in rotation and one AMRAP phase', () => {
    const emom = buildTimeline(circuitFromTemplate(TEMPLATES.find((t) => t.key === 'emom')!, (id) => all.get(id)));
    const work = emom.phases.filter((p) => p.kind === 'work');
    expect(work).toHaveLength(12);
    expect(work.every((p) => p.style === 'emom' && p.durationMs === 60000)).toBe(true);
    expect(work.map((p) => p.exerciseIndex).slice(0, 4)).toEqual([0, 1, 2, 0]);

    const amrap = buildTimeline(circuitFromTemplate(TEMPLATES.find((t) => t.key === 'amrap')!, (id) => all.get(id)));
    expect(amrap.phases.map((p) => p.kind + ':' + p.style)).toEqual(['getReady:undefined', 'work:amrap']);
    expect(amrap.phases[1].durationMs).toBe(900000);
  });

  it('points every phase at the next work phase', () => {
    const t = buildTimeline(circuitFromTemplate(TEMPLATES.find((x) => x.key === 'hiit-40-20')!, (id) => all.get(id)));
    for (const p of t.phases) {
      if (p.nextWorkPhaseIndex === undefined) continue;
      expect(p.nextWorkPhaseIndex).toBeGreaterThan(p.index);
      expect(t.phases[p.nextWorkPhaseIndex].kind).toBe('work');
      for (let i = p.index + 1; i < p.nextWorkPhaseIndex; i++) expect(t.phases[i].kind).not.toBe('work');
    }
    expect(t.phases.at(-1)!.nextWorkPhaseIndex).toBeUndefined();
  });

  it.each(TEMPLATES.filter((x) => x.blocks.every((b) => b.items.every((i) => i.mode === 'time'))).map((x) => [x.name, x] as const))(
    '%s: timeline length matches the builder estimate', (_n, def) => {
      const c = circuitFromTemplate(def, (id) => all.get(id));
      const est = c.blocks.reduce((s, b, i) => s + estimateBlock(b).totalSec + (i > 0 ? c.restBetweenBlocksSec : 0), c.getReadySec);
      expect(buildTimeline(c).totalTimedMs / 1000).toBe(est);
    });
});
