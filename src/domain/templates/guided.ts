import type { TemplateDef } from './templates';

/** Workouts that belong to the guided journeys. They are added to your workouts when you start one that uses them. */
type Item = [string, number] | [string, number, 'reps'];
const legs = (n: number, name: string, items: Item[], rounds = 3, rest = 45): TemplateDef => ({
  key: `legs-${String(n).padStart(2, '0')}`, name, tags: ['Legs', 'Strength'], getReadySec: 30, folder: 'Journey workouts',
  summary: `${items.length} exercises × ${rounds} rounds, ${rest} s between exercises`,
  blocks: [
    { kind: 'warmup', name: 'Warm-up', rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'circuit' },
      items: [{ id: 'ex_leg-swings', mode: 'time', durationSec: 40 }, { id: 'ex_hip-circles', mode: 'time', durationSec: 30 }] },
    { name, rounds, restBetweenExercisesSec: rest, restBetweenRoundsSec: 90, format: { type: 'circuit' },
      items: items.map(([id, v, reps]) => (reps ? { id: `ex_${id}`, mode: 'reps' as const, reps: v } : { id: `ex_${id}`, mode: 'time' as const, durationSec: v })) },
  ],
});

export const GUIDED_TEMPLATES: TemplateDef[] = [
  legs(1, 'Bodyweight Squats', [['bodyweight-squat', 12, 'reps'], ['glute-bridge', 12, 'reps'], ['wall-sit', 20]]),
  legs(2, 'Reverse Lunges', [['reverse-lunge', 8, 'reps'], ['bodyweight-squat', 12, 'reps'], ['bird-dog', 30]]),
  legs(3, 'Glute Bridges', [['glute-bridge', 15, 'reps'], ['clamshell', 12, 'reps'], ['single-leg-glute-bridge', 8, 'reps']]),
  legs(4, 'Wall Sit', [['wall-sit', 40], ['bodyweight-squat', 15, 'reps'], ['lateral-lunge', 8, 'reps']]),
  legs(5, 'Single-Leg Balance', [['single-leg-balance-hold', 40], ['reverse-lunge', 10, 'reps'], ['single-leg-glute-bridge', 10, 'reps']]),
  legs(6, 'Bulgarian Split Squats', [['bulgarian-split-squat', 8, 'reps'], ['glute-bridge', 15, 'reps'], ['wall-sit', 40]], 3, 60),
  legs(7, 'Goblet Squats', [['goblet-squat', 10, 'reps'], ['reverse-lunge', 10, 'reps'], ['single-leg-balance-hold', 40]], 3, 60),
  legs(8, 'Step-Ups', [['step-up', 10, 'reps'], ['goblet-squat', 10, 'reps'], ['single-leg-glute-bridge', 10, 'reps']], 3, 60),
  legs(9, 'Romanian Deadlifts', [['dumbbell-romanian-deadlift', 10, 'reps'], ['step-up', 10, 'reps'], ['lateral-lunge', 10, 'reps']], 3, 60),
  legs(10, 'Single-Leg Squats', [['single-leg-squat-to-bench', 6, 'reps'], ['dumbbell-romanian-deadlift', 10, 'reps'], ['bulgarian-split-squat', 8, 'reps']], 3, 60),
];
